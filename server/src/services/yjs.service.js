import * as Y from 'yjs';
import mongoose from 'mongoose';
import { File } from '../models/File.js';

class YjsDocumentManager {
  constructor() {
    this.docs = new Map(); // key: `${roomId}:${fileId}` => { doc, debounceTimer, lastSavedContent }
    this.saveDebounceMs = 2000;
  }

  getDocKey(roomId, fileId) {
    return `${roomId}:${fileId}`;
  }

  /**
   * Retrieves or initializes a Y.Doc for a specific room & file.
   * If not cached, loads the initial text from MongoDB File model.
   */
  async getOrCreateDoc(roomId, fileId) {
    const key = this.getDocKey(roomId, fileId);

    if (this.docs.has(key)) {
      return this.docs.get(key).doc;
    }

    const ydoc = new Y.Doc();
    const ytext = ydoc.getText('monaco');

    // Try loading initial content from MongoDB if valid ObjectId
    try {
      if (mongoose.Types.ObjectId.isValid(fileId)) {
        const fileRecord = await File.findOne({ roomId, _id: fileId });
        if (fileRecord && fileRecord.content) {
          ytext.insert(0, fileRecord.content);
        }
      }
    } catch (err) {
      console.error(`[Yjs] Error loading file ${fileId} from DB:`, err.message);
    }

    const docState = {
      doc: ydoc,
      roomId,
      fileId,
      debounceTimer: null,
      lastSavedContent: ytext.toString(),
    };

    // Listen to changes to debounce database persistence
    ydoc.on('update', (update, origin) => {
      // Avoid scheduling save if origin was server initial load
      if (origin !== 'server-init') {
        this.schedulePersistence(key);
      }
    });

    this.docs.set(key, docState);
    return ydoc;
  }

  /**
   * Applies a Yjs binary update (Uint8Array, Buffer, or base64) to the server doc
   */
  async applyUpdate(roomId, fileId, updateData, socketId) {
    try {
      const ydoc = await this.getOrCreateDoc(roomId, fileId);
      let updateBuffer;

      if (typeof updateData === 'string') {
        updateBuffer = Buffer.from(updateData, 'base64');
      } else if (Buffer.isBuffer(updateData)) {
        updateBuffer = new Uint8Array(updateData.buffer, updateData.byteOffset, updateData.byteLength);
      } else if (updateData instanceof Uint8Array) {
        updateBuffer = updateData;
      } else if (updateData?.buffer) {
        updateBuffer = new Uint8Array(updateData.buffer);
      } else if (Array.isArray(updateData)) {
        updateBuffer = new Uint8Array(updateData);
      } else {
        updateBuffer = new Uint8Array(updateData);
      }

      Y.applyUpdate(ydoc, updateBuffer, socketId);
    } catch (err) {
      console.error(`[Yjs applyUpdate Error] Room: ${roomId}, File: ${fileId}:`, err.message);
    }
  }

  /**
   * Encodes the current state of the document as a Yjs update
   */
  async getDocumentState(roomId, fileId) {
    const ydoc = await this.getOrCreateDoc(roomId, fileId);
    return Y.encodeStateAsUpdate(ydoc);
  }

  /**
   * Returns current raw text from Y.Doc
   */
  async getDocumentText(roomId, fileId) {
    const ydoc = await this.getOrCreateDoc(roomId, fileId);
    return ydoc.getText('monaco').toString();
  }

  /**
   * Debounces saving file content back to MongoDB
   */
  schedulePersistence(key) {
    const docState = this.docs.get(key);
    if (!docState) return;

    if (docState.debounceTimer) {
      clearTimeout(docState.debounceTimer);
    }

    docState.debounceTimer = setTimeout(async () => {
      try {
        await this.persistToDatabase(key);
      } catch (err) {
        console.error(`[Yjs schedulePersistence Error] ${key}:`, err.message);
      }
    }, this.saveDebounceMs);
  }

  /**
   * Flushes and saves document to MongoDB
   */
  async persistToDatabase(key) {
    const docState = this.docs.get(key);
    if (!docState) return;

    try {
      const currentText = docState.doc.getText('monaco').toString();
      if (currentText === docState.lastSavedContent) {
        return;
      }

      if (mongoose.Types.ObjectId.isValid(docState.fileId)) {
        await File.findOneAndUpdate(
          { roomId: docState.roomId, _id: docState.fileId },
          { content: currentText, updatedAt: new Date() }
        );
      }
      docState.lastSavedContent = currentText;
    } catch (err) {
      console.error(`[Yjs Persistence Error] File ${docState.fileId}:`, err.message);
    }
  }

  /**
   * Flush and cleanup docs when a room is inactive or deleted
   */
  async cleanupRoom(roomId) {
    for (const [key, docState] of this.docs.entries()) {
      if (docState.roomId === roomId) {
        if (docState.debounceTimer) {
          clearTimeout(docState.debounceTimer);
        }
        await this.persistToDatabase(key);
        docState.doc.destroy();
        this.docs.delete(key);
      }
    }
  }
}

export const yjsManager = new YjsDocumentManager();

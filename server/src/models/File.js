import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    path: {
      type: String,
      trim: true,
      default: function () {
        return '/' + this.name;
      },
    },
    language: {
      type: String,
      required: true,
      default: 'javascript',
    },
    content: {
      type: String,
      default: '',
    },
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

fileSchema.index({ roomId: 1, name: 1 }, { unique: true });
fileSchema.index({ projectId: 1, createdAt: 1 });

export const File = mongoose.model('File', fileSchema);


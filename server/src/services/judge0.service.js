import axios from 'axios';
import { config } from '../config/env.js';

export const SUPPORTED_LANGUAGES = [
  {
    id: 'javascript',
    name: 'JavaScript (Node.js 20)',
    judge0Id: 93,
    extension: 'js',
    executable: true,
    monacoId: 'javascript',
    defaultCode: `// CodeSync - JavaScript Playground
function greet(name) {
  return \`Hello, \${name}! Welcome to CodeSync.\`;
}

console.log(greet("Developer"));
console.log("Current time:", new Date().toISOString());

// Test calculation
const sum = [1, 2, 3, 4, 5].reduce((acc, curr) => acc + curr, 0);
console.log("Array sum:", sum);
`
  },
  {
    id: 'typescript',
    name: 'TypeScript (5.0.3)',
    judge0Id: 94,
    extension: 'ts',
    executable: true,
    monacoId: 'typescript',
    defaultCode: `// CodeSync - TypeScript Playground
interface User {
  id: number;
  name: string;
  role: 'owner' | 'editor' | 'viewer';
}

const currentUser: User = {
  id: 1,
  name: "CodeSync Collaborator",
  role: "editor"
};

console.log("Active User:", currentUser);
`
  },
  {
    id: 'python',
    name: 'Python (3.11.2)',
    judge0Id: 92,
    extension: 'py',
    executable: true,
    monacoId: 'python',
    defaultCode: `# CodeSync - Python Playground
def fibonacci(n):
    sequence = [0, 1]
    for i in range(2, n):
        sequence.append(sequence[-1] + sequence[-2])
    return sequence[:n]

print("Fibonacci Series (first 10 numbers):")
print(fibonacci(10))
`
  },
  {
    id: 'java',
    name: 'Java (OpenJDK 17)',
    judge0Id: 91,
    extension: 'java',
    executable: true,
    monacoId: 'java',
    defaultCode: `// CodeSync - Java Playground
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello from CodeSync Java Runtime!");
        int a = 10, b = 25;
        System.out.println("Sum of " + a + " + " + b + " = " + (a + b));
    }
}
`
  },
  {
    id: 'c',
    name: 'C (GCC 13.2.0)',
    judge0Id: 105,
    extension: 'c',
    executable: true,
    monacoId: 'c',
    defaultCode: `#include <stdio.h>

int main() {
    printf("Hello from CodeSync C Runtime!\\n");
    for (int i = 1; i <= 5; i++) {
        printf("Iteration: %d\\n", i);
    }
    return 0;
}
`
  },
  {
    id: 'cpp',
    name: 'C++ (GCC 13.2.0)',
    judge0Id: 105,
    extension: 'cpp',
    executable: true,
    monacoId: 'cpp',
    defaultCode: `#include <iostream>
#include <vector>
#include <numeric>

int main() {
    std::cout << "Hello from CodeSync C++20!" << std::endl;
    std::vector<int> nums = {10, 20, 30, 40, 50};
    int total = std::accumulate(nums.begin(), nums.end(), 0);
    std::cout << "Total Sum: " << total << std::endl;
    return 0;
}
`
  },
  {
    id: 'csharp',
    name: 'C# (Mono 6.12)',
    judge0Id: 51,
    extension: 'cs',
    executable: true,
    monacoId: 'csharp',
    defaultCode: `using System;

public class Program {
    public static void Main() {
        Console.WriteLine("Hello from CodeSync C# Platform!");
    }
}
`
  },
  {
    id: 'go',
    name: 'Go (1.20.1)',
    judge0Id: 95,
    extension: 'go',
    executable: true,
    monacoId: 'go',
    defaultCode: `package main

import "fmt"

func main() {
    fmt.Println("Hello from CodeSync Go Runtime!")
    messages := []string{"Real-Time", "CRDT", "Collaboration", "CodeSync"}
    for i, msg := range messages {
        fmt.Printf("[%d] %s\\n", i+1, msg)
    }
}
`
  },
  {
    id: 'rust',
    name: 'Rust (1.68.2)',
    judge0Id: 73,
    extension: 'rs',
    executable: true,
    monacoId: 'rust',
    defaultCode: `fn main() {
    println!("Hello from CodeSync Rust Runtime!");
    let numbers = vec![1, 2, 3, 4, 5];
    let sum: i32 = numbers.iter().sum();
    println!("Vector sum: {}", sum);
}
`
  },
  {
    id: 'php',
    name: 'PHP (8.2.3)',
    judge0Id: 68,
    extension: 'php',
    executable: true,
    monacoId: 'php',
    defaultCode: `<?php
echo "Hello from CodeSync PHP Runtime!\\n";
$items = ["Vite", "React", "Express", "MongoDB", "Yjs", "Socket.IO"];
print_r($items);
?>
`
  },
  {
    id: 'ruby',
    name: 'Ruby (3.2.2)',
    judge0Id: 72,
    extension: 'rb',
    executable: true,
    monacoId: 'ruby',
    defaultCode: `# CodeSync - Ruby Playground
puts "Hello from CodeSync Ruby Runtime!"
(1..5).each do |num|
  puts "Step #{num}: Active"
end
`
  },
  {
    id: 'sql',
    name: 'SQL (SQLite 3.41)',
    judge0Id: 82,
    extension: 'sql',
    executable: true,
    monacoId: 'sql',
    defaultCode: `-- CodeSync - SQLite Playground
CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, role TEXT);
INSERT INTO users (name, role) VALUES ('Alice', 'owner'), ('Bob', 'editor');
SELECT * FROM users;
`
  },
  {
    id: 'html',
    name: 'HTML',
    judge0Id: null,
    extension: 'html',
    executable: false,
    monacoId: 'html',
    defaultCode: `<!DOCTYPE html>
<html>
<head>
  <title>CodeSync Web Preview</title>
</head>
<body>
  <h1>Welcome to CodeSync</h1>
  <p>Real-time collaborative editing made simple.</p>
</body>
</html>
`
  },
  {
    id: 'css',
    name: 'CSS',
    judge0Id: null,
    extension: 'css',
    executable: false,
    monacoId: 'css',
    defaultCode: `/* CodeSync Stylesheet */
body {
  font-family: system-ui, sans-serif;
  background-color: #0d1117;
  color: #c9d1d9;
}
`
  },
  {
    id: 'json',
    name: 'JSON',
    judge0Id: null,
    extension: 'json',
    executable: false,
    monacoId: 'json',
    defaultCode: `{
  "name": "codesync-project",
  "version": "1.0.0",
  "collaborative": true,
  "realtimeEngine": "Yjs CRDT"
}
`
  }
];

export async function executeCode({ language, sourceCode, stdin = '' }) {
  const langConfig = SUPPORTED_LANGUAGES.find(
    (l) => l.id === language || l.monacoId === language
  );

  if (!langConfig) {
    throw new Error(`Unsupported programming language: ${language}`);
  }

  if (!langConfig.executable || !langConfig.judge0Id) {
    return {
      status: { id: 3, description: 'Syntax-only Language' },
      stdout: '',
      stderr: `[Info] '${langConfig.name}' is a syntax-highlighted markup or data format and does not have a server-side execution runtime.`,
      compile_output: '',
      time: '0.00',
      memory: 0,
      exit_code: 0,
    };
  }

  const apiKey = config.judge0.apiKey;
  const baseUrl = config.judge0.baseUrl;
  const apiHost = config.judge0.apiHost;

  // Check if Judge0 is configured with a valid key
  if (!apiKey || apiKey.trim() === '') {
    return {
      status: { id: 13, description: 'Service Not Configured' },
      stdout: '',
      stderr: `[CodeSync Execution Notice]\nExternal code execution provider (Judge0) is not configured with an API key.\n\nTo enable live execution for all 12+ compilers & runtimes:\n1. Obtain a free Judge0 key from RapidAPI (https://rapidapi.com/judge0-official/api/judge0-ce)\n2. Set JUDGE0_API_KEY=your_key in server/.env\n3. Restart the server.\n\n(Never execute submitted untrusted code directly in the host server for security isolation).`,
      compile_output: '',
      time: '0.00',
      memory: 0,
      exit_code: 1,
      isConfigNotice: true,
    };
  }

  try {
    const headers = {
      'Content-Type': 'application/json',
      'X-RapidAPI-Key': apiKey,
      'X-RapidAPI-Host': apiHost,
    };

    // Submit code to Judge0
    const submissionRes = await axios.post(
      `${baseUrl}/submissions?base64_encoded=false&wait=true`,
      {
        source_code: sourceCode,
        language_id: langConfig.judge0Id,
        stdin: stdin || '',
        cpu_time_limit: 5,
        wall_time_limit: 10,
        memory_limit: 128000,
      },
      {
        headers,
        timeout: config.judge0.timeoutMs,
      }
    );

    const data = submissionRes.data;

    return {
      status: data.status || { id: 3, description: 'Completed' },
      stdout: data.stdout || '',
      stderr: data.stderr || '',
      compile_output: data.compile_output || '',
      time: data.time || '0.00',
      memory: data.memory || 0,
      exit_code: data.exit_code ?? 0,
    };
  } catch (err) {
    console.error('[Judge0 Execution Error]:', err.message);

    if (err.response && (err.response.status === 401 || err.response.status === 403)) {
      return {
        status: { id: 13, description: 'Authentication Required' },
        stdout: '',
        stderr: `[Judge0 Authentication Failed] Invalid or expired RapidAPI Key for Judge0.\nPlease verify JUDGE0_API_KEY in server/.env.`,
        compile_output: '',
        time: '0.00',
        memory: 0,
        exit_code: 1,
      };
    }

    return {
      status: { id: 11, description: 'Execution Gateway Error' },
      stdout: '',
      stderr: `[Execution Error] ${err.response?.data?.message || err.message}`,
      compile_output: '',
      time: '0.00',
      memory: 0,
      exit_code: 1,
    };
  }
}


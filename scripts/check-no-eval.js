#!/usr/bin/env node
/**
 * Check for eval() usage (SPEC-001 INV-002, AC-1.1.3, AC-1.2.2)
 * Fails if any eval() or exec() calls are found in production code.
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

const ROOT = process.cwd();
const SRC_DIR = join(ROOT, 'src');
const EXCLUDE_DIRS = ['node_modules', '.next', 'dist', 'build', '.git'];

function findFiles(dir) {
  const files = [];
  const entries = readdirSync(dir);

  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      if (!EXCLUDE_DIRS.includes(entry)) {
        files.push(...findFiles(fullPath));
      }
    } else if (extname(entry) === '.ts' || extname(entry) === '.tsx') {
      // Skip test files
      if (
        !entry.endsWith('.test.ts') &&
        !entry.endsWith('.test.tsx') &&
        !entry.endsWith('.spec.ts') &&
        !entry.endsWith('.spec.tsx')
      ) {
        files.push(fullPath);
      }
    }
  }

  return files;
}

function checkFile(filePath) {
  const content = readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const violations = [];

  // Patterns to detect dangerous eval/exec usage
  // Allow: pg.exec(), child_process.exec(), etc. (qualified calls)
  // Flag: eval(), exec(), Function(), setTimeout("string"), setInterval("string")
  const patterns = [
    /\beval\s*\(/,
    /^\s*exec\s*\(/, // exec( at start of statement (not qualified)
    /\bFunction\s*\(/,
    /\bsetTimeout\s*\([^,]*['"`][^'"`]*['"`]/, // setTimeout with string
    /\bsetInterval\s*\([^,]*['"`][^'"`]*['"`]/, // setInterval with string
  ];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Skip comments
    if (line.trim().startsWith('//') || line.trim().startsWith('*')) continue;

    for (const pattern of patterns) {
      const match = line.match(pattern);
      if (match) {
        violations.push({
          line: i + 1,
          column: match.index ?? 0,
          match: match[0],
        });
      }
    }
  }

  return violations;
}

function main() {
  const files = findFiles(SRC_DIR);
  let totalViolations = 0;

  for (const file of files) {
    const violations = checkFile(file);
    if (violations.length > 0) {
      console.error(`\n${file}:`);
      for (const v of violations) {
        console.error(`  Line ${v.line}, Col ${v.column}: ${v.match}`);
      }
      totalViolations += violations.length;
    }
  }

  if (totalViolations > 0) {
    console.error(`\n❌ Found ${totalViolations} eval/exec usage violations`);
    process.exit(1);
  } else {
    console.log('✅ No eval/exec usage found');
    process.exit(0);
  }
}

main();

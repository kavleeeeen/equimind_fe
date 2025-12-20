#!/usr/bin/env node
// This script applies the expo patch directly to node_modules
const fs = require('fs');
const path = require('path');

console.log('Applying RCTReleaseLevel patches...');

// Patch 1: ExpoReactNativeFactory.swift
const expoFile = path.join(__dirname, 'node_modules', 'expo', 'ios', 'AppDelegates', 'ExpoReactNativeFactory.swift');
if (fs.existsSync(expoFile)) {
  console.log('Patching ExpoReactNativeFactory.swift...');
  let content = fs.readFileSync(expoFile, 'utf8');

  if (content.includes('super.init(delegate: delegate, releaseLevel: releaseLevel)')) {
    const pattern = /    let releaseLevel = \(Bundle\.main\.object\(forInfoDictionaryKey: "ReactNativeReleaseLevel"\) as\? String\)\s+\.flatMap \{ \[\s+"canary": RCTReleaseLevel\.Canary,\s+"experimental": RCTReleaseLevel\.Experimental,\s+"stable": RCTReleaseLevel\.Stable\s+\]\[\$0\.lowercased\(\)\]\s+\}\s+\?\? RCTReleaseLevel\.Stable\s+/s;
    content = content.replace(pattern, '');
    content = content.replace(/super\.init\(delegate: delegate, releaseLevel: releaseLevel\)/g, 'super.init(delegate: delegate)');
    fs.writeFileSync(expoFile, content, 'utf8');
    console.log('  ✔ ExpoReactNativeFactory.swift patched');
  } else {
    console.log('  ✔ ExpoReactNativeFactory.swift already patched');
  }
} else {
  console.log('  ⚠ ExpoReactNativeFactory.swift not found');
}

// Patch 2: EXDevLauncherController.m
const devLauncherFile = path.join(__dirname, 'node_modules', 'expo-dev-launcher', 'ios', 'EXDevLauncherController.m');
if (fs.existsSync(devLauncherFile)) {
  console.log('Patching EXDevLauncherController.m...');
  let content = fs.readFileSync(devLauncherFile, 'utf8');

  if (content.includes('getReactNativeReleaseLevel')) {
    // Split by lines for easier manipulation
    let lines = content.split('\n');
    let newLines = [];
    let skipUntilEnd = false;
    let braceCount = 0;
    let seenOpeningBrace = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Start skipping when we find the method
      if (line.includes('-(RCTReleaseLevel)getReactNativeReleaseLevel')) {
        skipUntilEnd = true;
        braceCount = 0;
        seenOpeningBrace = false;
        continue;
      }

      // Count braces while skipping
      if (skipUntilEnd) {
        for (const char of line) {
          if (char === '{') {
            braceCount++;
            seenOpeningBrace = true;
          }
          if (char === '}') braceCount--;
        }

        // Stop skipping when we've closed all braces (back to 0) after seeing the opening brace
        if (seenOpeningBrace && braceCount === 0) {
          skipUntilEnd = false;
          continue;
        }
        continue;
      }

      // Fix line 89: Remove releaseLevel parameter
      if (line.includes('initWithDelegate:self releaseLevel:[self getReactNativeReleaseLevel]')) {
        newLines.push(line.replace(' releaseLevel:[self getReactNativeReleaseLevel]', ''));
      } else {
        newLines.push(line);
      }
    }

    content = newLines.join('\n');
    fs.writeFileSync(devLauncherFile, content, 'utf8');
    console.log('  ✔ EXDevLauncherController.m patched');
  } else {
    console.log('  ✔ EXDevLauncherController.m already patched');
  }
} else {
  console.log('  ⚠ EXDevLauncherController.m not found');
}

console.log('✔ All patches applied successfully');

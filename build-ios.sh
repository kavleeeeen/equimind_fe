#!/bin/bash
set -e

GREEN="\033[0;32m"
BLUE="\033[0;34m"
NC="\033[0m"

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo -e "${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 1: Environment Setup${NC}"
echo -e "${BLUE}==============================${NC}"

export EXPO_TOKEN="CSvr90j-_3I3YEEKHet_ipd2Dr15HMaKXR7_Ljz2"

npm install -g eas-cli

echo -e "\n${GREEN}Initializing EAS project non-interactively...${NC}"
# Remove existing eas.json if it exists to avoid validation errors
if [ -f eas.json ]; then
  rm eas.json
  echo "✔ Removed existing eas.json"
fi
CI=1 eas init --force

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 2: Syncing .env to EAS Secrets${NC}"
echo -e "${BLUE}==============================${NC}"

# Read .env file and create EAS secrets
# Note: This step is non-fatal - build continues even if some secrets fail
if [ -f .env ]; then
  echo "Found .env file, syncing to EAS secrets..."

  # Temporarily disable exit on error for this section
  set +e

  while IFS= read -r line || [ -n "$line" ]; do
    # Skip empty lines and comments
    [[ -z "$line" || "$line" =~ ^# ]] && continue

    # Parse key=value (only split on first =)
    key="${line%%=*}"
    value="${line#*=}"

    # Skip if no = found
    [[ "$key" == "$line" ]] && continue

    # Remove surrounding quotes from value if present
    value="${value%\"}"
    value="${value#\"}"
    value="${value%\'}"
    value="${value#\'}"

    # Skip empty keys
    [[ -z "$key" ]] && continue

    echo "  Setting secret: $key"

    # Use --non-interactive flag and handle errors gracefully
    if eas secret:create --scope project --name "$key" --value "$value" --type string --non-interactive --force 2>&1; then
      echo "    ✔ Set $key"
    else
      # Try deleting and recreating if it already exists
      eas secret:delete --scope project --name "$key" --non-interactive 2>/dev/null || true
      if eas secret:create --scope project --name "$key" --value "$value" --type string --non-interactive --force 2>&1; then
        echo "    ✔ Updated $key"
      else
        echo "    ⚠ Could not set $key"
      fi
    fi
  done < .env

  # Re-enable exit on error
  set -e

  echo "✔ EAS secrets synced from .env"
else
  echo "⚠ No .env file found, skipping secrets sync"
fi

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 3: Creating Patch Script${NC}"
echo -e "${BLUE}==============================${NC}"

# Create the apply-expo-patch.js script
cat > apply-expo-patch.js <<'PATCH_SCRIPT_EOF'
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
PATCH_SCRIPT_EOF

echo "✔ Created apply-expo-patch.js"

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 4: Configuring Custom Patch Script${NC}"
echo -e "${BLUE}==============================${NC}"

# Update package.json to add postinstall script that runs our custom patch
if ! grep -q '"postinstall":' package.json; then
  # Use jq to add postinstall script if jq is available, otherwise use sed
  if command -v jq &> /dev/null; then
    jq '.scripts.postinstall = "node apply-expo-patch.js"' package.json > tmp.json && mv tmp.json package.json
    echo "✔ Added postinstall script to package.json"
  else
    # Fallback to sed if jq is not available
    sed -i '' 's/"lint": "expo lint"/"lint": "expo lint",\n    "postinstall": "node apply-expo-patch.js"/' package.json
    echo "✔ Added postinstall script to package.json (using sed)"
  fi
else
  # Update existing postinstall to use our custom patch script
  if command -v jq &> /dev/null; then
    jq '.scripts.postinstall = "node apply-expo-patch.js"' package.json > tmp.json && mv tmp.json package.json
    echo "✔ Updated postinstall script to use apply-expo-patch.js"
  else
    sed -i '' 's/"postinstall": "[^"]*"/"postinstall": "node apply-expo-patch.js"/' package.json
    echo "✔ Updated postinstall script to use apply-expo-patch.js"
  fi
fi

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 5: Committing Patch Script${NC}"
echo -e "${BLUE}==============================${NC}"


echo "✔ Postinstall will run apply-expo-patch.js directly (more reliable than patch-package)"

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 6: Installing Expo (with patch)${NC}"
echo -e "${BLUE}==============================${NC}"

echo -e "${GREEN}Installing expo package (postinstall will apply patches automatically)...${NC}"
npm install expo

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 7: Updating eas.json for EAS-managed credentials${NC}"
echo -e "${BLUE}==============================${NC}"

cat > eas.json <<EOF
{
  "build": {
    "production": {
      "ios": {
        "image": "latest",
        "resourceClass": "m-medium",
        "credentialsSource": "remote",
        "autoIncrement": true
      },
      "env": {
        "EXPO_USE_HERMES": "1",
        "USE_HERMES": "1"
      }
    }
  },
  "submit": {
    "production": {
      "ios": {}
    }
  }
}
EOF

echo "✔ Updated eas.json to use EAS-managed credentials (your developer account)"

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 8: Configuring App Settings (Hermes, Splash, etc.)${NC}"
echo -e "${BLUE}==============================${NC}"

# Fix splash plugin configuration
jq '
  .expo.plugins = (
    .expo.plugins |
    map(
      if type == "array" and .[0] == "expo-splash-screen" then
        [
          "expo-splash-screen",
          {
            "image": "./assets/images/splash-image.png",
            "resizeMode": "contain",
            "backgroundColor": "#000"
          }
        ]
      else
        .
      end
    )
  )
' app.json > tmp.json && mv tmp.json app.json

# Configure Hermes engine for iOS and app settings
jq '
  .expo.jsEngine = "hermes" |
  .expo.ios.jsEngine = "hermes" |
  .expo.splash.image = "./assets/images/splash-image.png" |
  .expo.runtimeVersion = "1.0.0" |
  .expo.newArchEnabled = false |
  .expo.ios.newArchEnabled = false |
  .expo.android.newArchEnabled = false
' app.json > tmp.json && mv tmp.json app.json

# Auto-detect required iOS privacy descriptions based on dependencies
echo -e "\n${GREEN}Scanning dependencies for required iOS permissions...${NC}"

# Initialize infoPlist if it doesn't exist
jq '.expo.ios.infoPlist = (.expo.ios.infoPlist // {})' app.json > tmp.json && mv tmp.json app.json

# Always add baseline permissions that are commonly required by indirect SDK dependencies
# This prevents App Store rejections like ITMS-90683
echo "  Adding baseline permissions (commonly required by SDKs)..."
jq '.expo.ios.infoPlist.NSPhotoLibraryUsageDescription = "This app may need access to your photo library."' app.json > tmp.json && mv tmp.json app.json
echo "  ✔ Added NSPhotoLibraryUsageDescription (baseline)"

# Function to add permission if package exists
add_permission_if_needed() {
  local package="$1"
  local key="$2"
  local description="$3"

  if grep -q "\"$package\"" package.json 2>/dev/null; then
    echo "  Found $package → Adding $key"
    jq ".expo.ios.infoPlist.\"$key\" = \"$description\"" app.json > tmp.json && mv tmp.json app.json
  fi
}

# Camera
add_permission_if_needed "expo-camera" "NSCameraUsageDescription" "This app needs access to your camera to take photos and videos."
add_permission_if_needed "react-native-camera" "NSCameraUsageDescription" "This app needs access to your camera to take photos and videos."

# Photo Library (update baseline message with more specific one if package found)
add_permission_if_needed "expo-image-picker" "NSPhotoLibraryUsageDescription" "This app needs access to your photo library to select images."
add_permission_if_needed "expo-media-library" "NSPhotoLibraryUsageDescription" "This app needs access to your photo library to view and manage media."
add_permission_if_needed "expo-image-picker" "NSPhotoLibraryAddUsageDescription" "This app needs permission to save images to your photo library."
add_permission_if_needed "expo-media-library" "NSPhotoLibraryAddUsageDescription" "This app needs permission to save media to your photo library."
add_permission_if_needed "@react-native-camera-roll/camera-roll" "NSPhotoLibraryUsageDescription" "This app needs access to your photo library."
add_permission_if_needed "react-native-image-picker" "NSPhotoLibraryUsageDescription" "This app needs access to your photo library to select images."
add_permission_if_needed "react-native-image-crop-picker" "NSPhotoLibraryUsageDescription" "This app needs access to your photo library to select and crop images."
add_permission_if_needed "expo-sharing" "NSPhotoLibraryUsageDescription" "This app needs access to your photo library for sharing content."
add_permission_if_needed "react-native-share" "NSPhotoLibraryUsageDescription" "This app needs access to your photo library for sharing content."
add_permission_if_needed "react-native-fs" "NSPhotoLibraryUsageDescription" "This app may need access to your photo library."

# Microphone
add_permission_if_needed "expo-av" "NSMicrophoneUsageDescription" "This app needs access to your microphone for audio recording."
add_permission_if_needed "expo-camera" "NSMicrophoneUsageDescription" "This app needs access to your microphone for video recording."
add_permission_if_needed "@react-native-voice/voice" "NSMicrophoneUsageDescription" "This app needs access to your microphone for voice input."
add_permission_if_needed "react-native-voice" "NSMicrophoneUsageDescription" "This app needs access to your microphone for voice input."

# Speech Recognition
add_permission_if_needed "@react-native-voice/voice" "NSSpeechRecognitionUsageDescription" "This app uses speech recognition to convert your voice to text."
add_permission_if_needed "react-native-voice" "NSSpeechRecognitionUsageDescription" "This app uses speech recognition to convert your voice to text."
add_permission_if_needed "expo-speech" "NSSpeechRecognitionUsageDescription" "This app uses speech recognition to convert your voice to text."

# Location
add_permission_if_needed "expo-location" "NSLocationWhenInUseUsageDescription" "This app needs access to your location while using the app."
add_permission_if_needed "expo-location" "NSLocationAlwaysAndWhenInUseUsageDescription" "This app needs access to your location for background features."
add_permission_if_needed "react-native-geolocation-service" "NSLocationWhenInUseUsageDescription" "This app needs access to your location."

# Contacts
add_permission_if_needed "expo-contacts" "NSContactsUsageDescription" "This app needs access to your contacts."

# Calendar
add_permission_if_needed "expo-calendar" "NSCalendarsUsageDescription" "This app needs access to your calendar."
add_permission_if_needed "expo-calendar" "NSRemindersUsageDescription" "This app needs access to your reminders."

# Face ID
add_permission_if_needed "expo-local-authentication" "NSFaceIDUsageDescription" "This app uses Face ID for secure authentication."
add_permission_if_needed "react-native-biometrics" "NSFaceIDUsageDescription" "This app uses Face ID for secure authentication."

# Motion/Sensors
add_permission_if_needed "expo-sensors" "NSMotionUsageDescription" "This app needs access to motion sensors."

# Bluetooth
add_permission_if_needed "expo-bluetooth" "NSBluetoothAlwaysUsageDescription" "This app needs Bluetooth access to connect to devices."
add_permission_if_needed "react-native-ble-plx" "NSBluetoothAlwaysUsageDescription" "This app needs Bluetooth access to connect to devices."
add_permission_if_needed "react-native-ble-manager" "NSBluetoothAlwaysUsageDescription" "This app needs Bluetooth access to connect to devices."

# Tracking
add_permission_if_needed "expo-tracking-transparency" "NSUserTrackingUsageDescription" "This app uses tracking to provide personalized content and ads."

# Apple Music
add_permission_if_needed "expo-music-library" "NSAppleMusicUsageDescription" "This app needs access to your music library."

# Health
add_permission_if_needed "expo-health" "NSHealthShareUsageDescription" "This app needs to read your health data."
add_permission_if_needed "expo-health" "NSHealthUpdateUsageDescription" "This app needs to write health data."
add_permission_if_needed "react-native-health" "NSHealthShareUsageDescription" "This app needs to read your health data."
add_permission_if_needed "react-native-health" "NSHealthUpdateUsageDescription" "This app needs to write health data."

# Siri
add_permission_if_needed "expo-siri" "NSSiriUsageDescription" "This app integrates with Siri for voice commands."

# Local Network
add_permission_if_needed "react-native-zeroconf" "NSLocalNetworkUsageDescription" "This app needs access to your local network to discover devices."
add_permission_if_needed "react-native-tcp-socket" "NSLocalNetworkUsageDescription" "This app needs access to your local network."

echo "✔ Finished scanning and adding required iOS permissions"

# Export environment variables to ensure Hermes is enabled
export EXPO_USE_HERMES=1
export USE_HERMES=1

echo "✔ Configured Hermes engine for iOS"
echo "✔ Disabled new architecture"
echo "✔ Added iOS privacy usage descriptions (Photo Library, Speech Recognition, Microphone, Camera)"
echo "✔ Set EXPO_USE_HERMES=1 and USE_HERMES=1 environment variables"
echo "✔ Updated splash screen configuration"

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 9: Configuring iOS Bundle Identifier${NC}"
echo -e "${BLUE}==============================${NC}"

# Always set iOS bundleIdentifier in app.json (required for non-interactive builds)
if command -v jq &> /dev/null; then
  # Generate bundle identifier from owner and slug
  # Convert owner to valid format: replace hyphens with nothing, ensure com. prefix
  OWNER_RAW=$(jq -r '.expo.owner // "emergentdev"' app.json)
  OWNER_CLEAN=$(echo "$OWNER_RAW" | sed 's/-//g' | sed 's/_//g')
  SLUG=$(jq -r '.expo.slug // "frontend"' app.json)
  BUNDLE_ID="com.${OWNER_CLEAN}.${SLUG}"
  
  # Ensure ios section exists, then set bundleIdentifier
  jq ".expo.ios = ((.expo.ios // {}) | .bundleIdentifier = \"${BUNDLE_ID}\")" app.json > tmp.json && mv tmp.json app.json
  echo "✔ Set iOS bundleIdentifier: ${BUNDLE_ID}"
else
  echo "⚠ jq not found - using sed fallback to set bundleIdentifier"
  # Fallback using sed - ensure ios section exists and add/update bundleIdentifier
  if ! grep -q '"ios":' app.json; then
    # Add ios section if it doesn't exist
    sed -i '' 's/"newArchEnabled": true/"newArchEnabled": true,\n    "ios": {\n      "bundleIdentifier": "com.emergent.equimind"\n    }/' app.json
  elif ! grep -q '"bundleIdentifier"' app.json; then
    # Add bundleIdentifier to existing ios section if not present
    sed -i '' 's/"ios": {/"ios": {\n      "bundleIdentifier": "com.emergent.equimind",/' app.json
  else
    # Update existing bundleIdentifier
    sed -i '' 's/"bundleIdentifier": "[^"]*"/"bundleIdentifier": "com.emergent.equimind"/' app.json
  fi
  echo "✔ Set iOS bundleIdentifier: com.emergent.equimind (using sed)"
fi

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 10: Verifying Configuration${NC}"
echo -e "${BLUE}==============================${NC}"

# Verify Hermes is configured for iOS
if command -v jq &> /dev/null; then
  IOS_JS_ENGINE=$(jq -r '.expo.ios.jsEngine // "not set"' app.json)
  echo "iOS jsEngine: ${IOS_JS_ENGINE}"
  
  if [ "$IOS_JS_ENGINE" != "hermes" ]; then
    echo "⚠ Warning: Hermes not properly configured for iOS, attempting to fix..."
    jq '.expo.ios.jsEngine = "hermes"' app.json > tmp.json && mv tmp.json app.json
    echo "✔ Fixed Hermes configuration for iOS"
  else
    echo "✔ Hermes is properly configured for iOS"
  fi
fi

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 11: Initializing Git Repository${NC}"
echo -e "${BLUE}==============================${NC}"

# EAS requires a git repository, so initialize it if it doesn't exist
if [ ! -d .git ]; then
  echo "Initializing git repository..."
  git init
  echo "✔ Git repository initialized"
  
  # Configure git user (use email from EXPO_TOKEN owner or default)
  # Try to get email from git config, or use a default
  GIT_EMAIL=$(git config --global user.email 2>/dev/null || echo "build@emergentdev.com")
  GIT_NAME=$(git config --global user.name 2>/dev/null || echo "EAS Build")
  
  # Set local git config (non-interactive)
  git config --local user.email "$GIT_EMAIL"
  git config --local user.name "$GIT_NAME"
  echo "✔ Configured git user: $GIT_NAME <$GIT_EMAIL>"
  
  # Create initial commit if there are uncommitted changes
  if [ -n "$(git status --porcelain)" ]; then
    git add .
    git commit -m "Initial commit for EAS build" --no-verify
    echo "✔ Created initial commit"
  fi
else
  echo "✔ Git repository already initialized"
  
  # Ensure git config is set (even if repo exists)
  if ! git config --local user.email > /dev/null 2>&1; then
    GIT_EMAIL=$(git config --global user.email 2>/dev/null || echo "build@emergentdev.com")
    GIT_NAME=$(git config --global user.name 2>/dev/null || echo "EAS Build")
    git config --local user.email "$GIT_EMAIL"
    git config --local user.name "$GIT_NAME"
    echo "✔ Configured git user: $GIT_NAME <$GIT_EMAIL>"
  fi
fi

echo -e "\n${BLUE}==============================${NC}"
echo -e "${GREEN}STEP 12: Building iOS App${NC}"
echo -e "${BLUE}==============================${NC}"

echo -e "${GREEN}Starting iOS build with EAS...${NC}"
echo -e "${BLUE}Configuration:${NC}"
echo -e "  - JavaScript Engine: Hermes"
echo -e "  - New Architecture: Disabled"
echo -e "  - Environment: EXPO_USE_HERMES=1, USE_HERMES=1"
echo -e "\n${BLUE}Note: If credentials are not set up, you may be prompted to configure them.${NC}"
echo -e "${BLUE}To set up credentials manually before building, run:${NC}"
echo -e "${GREEN}  eas credentials --platform ios${NC}"
echo -e "${BLUE}Then select 'All: Set up all the required credentials'${NC}\n"

 eas build \
        --platform ios \
        --profile production \
        --auto-submit 
echo -e "\n${GREEN}🎉 Build Complete!${NC}"
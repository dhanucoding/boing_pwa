#!/bin/bash

# Create clean deployment directory
mkdir -p /Users/dhanumadhu/Documents/AG/CleanPWA

# Copy all necessary files for the PWA
cp /Users/dhanumadhu/Documents/AG/FirstAgProject/index.html /Users/dhanumadhu/Documents/AG/CleanPWA/
cp /Users/dhanumadhu/Documents/AG/FirstAgProject/manifest.json /Users/dhanumadhu/Documents/AG/CleanPWA/
cp /Users/dhanumadhu/Documents/AG/FirstAgProject/sw.js /Users/dhanumadhu/Documents/AG/CleanPWA/
cp /Users/dhanumadhu/Documents/AG/FirstAgProject/audio.js /Users/dhanumadhu/Documents/AG/CleanPWA/
cp /Users/dhanumadhu/Documents/AG/FirstAgProject/critter.js /Users/dhanumadhu/Documents/AG/CleanPWA/
cp /Users/dhanumadhu/Documents/AG/FirstAgProject/game.js /Users/dhanumadhu/Documents/AG/CleanPWA/
cp /Users/dhanumadhu/Documents/AG/FirstAgProject/style.css /Users/dhanumadhu/Documents/AG/CleanPWA/
cp /Users/dhanumadhu/Documents/AG/FirstAgProject/Boing_app_icon.png /Users/dhanumadhu/Documents/AG/CleanPWA/
cp /Users/dhanumadhu/Documents/AG/FirstAgProject/favicon.ico /Users/dhanumadhu/Documents/AG/CleanPWA/

echo "PWA files copied to CleanPWA directory"

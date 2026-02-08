import React from 'react';
import { StyleSheet, Dimensions, View } from 'react-native';
import { WebView } from 'react-native-webview';

const { width, height } = Dimensions.get('window');

interface Props {
  location: { latitude: number; longitude: number; latitudeDelta?: number; longitudeDelta?: number };
  onRegionChange: (region: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number }) => void;
}

export default function MapComponent({ location, onRegionChange }: Props) {
  const mapHtml = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
            body { margin: 0; padding: 0; height: 100vh; overflow: hidden; }
            #map { height: 100%; width: 100%; }
            .center-marker {
                position: absolute;
                top: 50%;
                left: 50%;
                width: 30px;
                height: 30px;
                margin: -30px 0 0 -15px;
                z-index: 1000;
                pointer-events: none;
            }
        </style>
    </head>
    <body>
        <div id="map"></div>
        <div class="center-marker">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="#171C4F">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
            </svg>
        </div>
        <script>
            var map = L.map('map', {
                zoomControl: false,
                attributionControl: false
            }).setView([${location.latitude}, ${location.longitude}], 16);

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
            }).addTo(map);

            map.on('moveend', function() {
                var center = map.getCenter();
                window.ReactNativeWebView.postMessage(JSON.stringify({
                    latitude: center.lat,
                    longitude: center.lng,
                    latitudeDelta: 0.005,
                    longitudeDelta: 0.005
                }));
            });
        </script>
    </body>
    </html>
  `;

  return (
    <View style={styles.container}>
      <WebView
        originWhitelist={['*']}
        source={{ html: mapHtml }}
        style={styles.map}
        onMessage={(event) => {
          try {
            const region = JSON.parse(event.nativeEvent.data);
            onRegionChange(region);
          } catch (e) {
            console.error('Failed to parse map message:', e);
          }
        }}
        scrollEnabled={false} // Prevent outer scroll
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: width,
    height: height,
  },
  map: {
    flex: 1,
  },
});

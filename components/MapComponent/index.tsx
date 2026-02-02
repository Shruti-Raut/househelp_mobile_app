import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

interface Props {
  location: any;
  onRegionChange: (region: any) => void;
}

export default function MapComponent({ location, onRegionChange }: Props) {
  return (
    <View style={[styles.map, styles.fallback]}>
      <Text style={styles.text}>Map is not supported on web in this view.</Text>
      <Text style={styles.subtext}>Showing coordinates: {location?.latitude?.toFixed(4)}, {location?.longitude?.toFixed(4)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    width: width,
    height: height,
  },
  fallback: {
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  text: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#666',
    textAlign: 'center',
  },
  subtext: {
    fontSize: 14,
    color: '#888',
    marginTop: 8,
  }
});

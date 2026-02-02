import React from 'react';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { StyleSheet, Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

interface Props {
  location: any;
  onRegionChange: (region: any) => void;
}

export default function MapComponent({ location, onRegionChange }: Props) {
  return (
    <MapView
      style={styles.map}
      provider={PROVIDER_GOOGLE}
      initialRegion={location}
      onRegionChangeComplete={onRegionChange}
    >
      <Marker coordinate={{ latitude: location.latitude, longitude: location.longitude }} />
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    width: width,
    height: height,
  },
});

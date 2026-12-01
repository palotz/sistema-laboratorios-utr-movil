import React, { PropsWithChildren } from 'react';
import {
  ImageBackground,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';

type ScreenBackgroundProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
}>;

export function ScreenBackground({ children, style }: ScreenBackgroundProps) {
  return (
    <ImageBackground
      source={require('../../assets/retro-circuit-background.jpeg')}
      resizeMode="cover"
      imageStyle={styles.backgroundImage}
      style={[styles.container, style]}
    >
      {children}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F5F6',
  },
  backgroundImage: {
    opacity: 0.3,
  },
});

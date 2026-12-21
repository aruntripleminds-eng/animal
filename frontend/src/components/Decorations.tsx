import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export const PawLogo: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <Svg width={size} height={size} viewBox="0 0 64 64">
    <Circle cx="32" cy="32" r="30" fill="#FFC82C" />
    <Path
      d="M32 34c-6.5 0-12 5.2-12 10.2 0 3.6 3 5.8 6.8 5.8 2 0 3.5-.7 5.2-.7s3.2.7 5.2.7c3.8 0 6.8-2.2 6.8-5.8C44 39.2 38.5 34 32 34z"
      fill="#F97316"
    />
    <Circle cx="18" cy="27" r="4.8" fill="#F97316" />
    <Circle cx="26.5" cy="19.5" r="5" fill="#F97316" />
    <Circle cx="37.5" cy="19.5" r="5" fill="#F97316" />
    <Circle cx="46" cy="27" r="4.8" fill="#F97316" />
  </Svg>
);

export const SunburstRays: React.FC<{ side: 'left' | 'right'; color?: string; size?: number }> = ({
  side,
  color = '#FFC82C',
  size = 24,
}) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    style={{ transform: [{ scaleX: side === 'right' ? -1 : 1 }] }}
  >
    <Rect x="4" y="4" width="12" height="4" rx="2" fill={color} transform="rotate(24 4 4)" />
    <Rect x="2" y="12.5" width="13" height="4" rx="2" fill={color} />
    <Rect x="4" y="21" width="12" height="4" rx="2" fill={color} transform="rotate(-24 4 21)" />
  </Svg>
);

export const CornerClouds: React.FC = () => (
  <View
    pointerEvents="none"
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 160,
      overflow: 'hidden',
    }}
  >
    <Svg width="100%" height="160" viewBox="0 0 400 160" preserveAspectRatio="none">
      <Path
        d="M-10 95 C15 72, 35 86, 52 108 L52 125 L-10 125 Z"
        fill="#FFD44D"
        opacity={0.75}
      />
      <Path
        d="M410 95 C382 70, 362 86, 344 108 L344 125 L410 125 Z"
        fill="#FFD44D"
        opacity={0.75}
      />
    </Svg>
  </View>
);

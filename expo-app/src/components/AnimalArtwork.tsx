import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
<<<<<<< HEAD
=======
import Svg, { Circle, Ellipse, G, Path, Rect, Defs, LinearGradient, Stop } from 'react-native-svg';
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
import { AnimalItem } from '../types/animal';
import { CATEGORIES } from '../data/animalsData';

interface AnimalArtworkProps {
  animal: AnimalItem;
  variant?: 'portrait' | 'closeup' | 'habitat';
  width?: number | string;
  height?: number;
}

<<<<<<< HEAD
=======
const VectorCreature: React.FC<{ keyName: string }> = ({ keyName }) => {
  switch (keyName) {
    case 'cow':
      return (
        <Svg viewBox="0 0 240 200" width="100%" height="100%">
          <Rect width="240" height="200" fill="#FFF2AF" />
          <Path d="M0 155 Q120 135 240 155 L240 200 L0 200 Z" fill="#84CC16" opacity={0.45} />
          <Path d="M160 135 L160 165 M185 135 L185 165 M210 135 L210 165 M150 145 L225 145 M150 156 L225 156" stroke="#D99B52" strokeWidth="5" strokeLinecap="round" />
          {/* Ears */}
          <Ellipse cx="62" cy="86" rx="22" ry="12" transform="rotate(-15 62 86)" fill="#1E293B" />
          <Ellipse cx="178" cy="86" rx="22" ry="12" transform="rotate(15 178 86)" fill="#1E293B" />
          {/* Horns */}
          <Path d="M84 56 Q74 36 88 32" stroke="#E5C07B" strokeWidth="8" fill="none" strokeLinecap="round" />
          <Path d="M156 56 Q166 36 152 32" stroke="#E5C07B" strokeWidth="8" fill="none" strokeLinecap="round" />
          {/* Head */}
          <Ellipse cx="120" cy="102" rx="52" ry="48" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <Path d="M72 78 Q98 62 110 92 Q85 104 70 95 Z" fill="#1E293B" />
          <Path d="M135 66 Q164 68 168 96 Q142 102 135 66 Z" fill="#1E293B" />
          {/* Eyes */}
          <Circle cx="95" cy="96" r="6" fill="#0B1941" />
          <Circle cx="97" cy="94" r="2" fill="#FFF" />
          <Circle cx="145" cy="96" r="6" fill="#0B1941" />
          <Circle cx="147" cy="94" r="2" fill="#FFF" />
          {/* Snout */}
          <Ellipse cx="120" cy="128" rx="34" ry="22" fill="#FBCFE8" stroke="#F472B6" strokeWidth="2" />
          <Circle cx="107" cy="125" r="4.5" fill="#BE185D" />
          <Circle cx="133" cy="125" r="4.5" fill="#BE185D" />
          <Path d="M110 138 Q120 145 130 138" stroke="#BE185D" strokeWidth="3" fill="none" strokeLinecap="round" />
        </Svg>
      );

    case 'penguin':
      return (
        <Svg viewBox="0 0 240 200" width="100%" height="100%">
          <Defs>
            <LinearGradient id="skyIce" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#7DD3FC" />
              <Stop offset="1" stopColor="#E0F2FE" />
            </LinearGradient>
          </Defs>
          <Rect width="240" height="200" fill="url(#skyIce)" />
          <Path d="M0 165 L55 120 L110 155 L175 110 L240 165 L240 200 L0 200 Z" fill="#FFFFFF" opacity={0.7} />
          {/* Body */}
          <Ellipse cx="120" cy="130" rx="48" ry="60" fill="#1E293B" />
          <Ellipse cx="120" cy="138" rx="34" ry="48" fill="#FFFFFF" />
          {/* Golden collar */}
          <Path d="M88 92 Q120 112 152 92 Q142 74 120 74 Q98 74 88 92 Z" fill="#FACC15" />
          {/* Head */}
          <Circle cx="120" cy="70" r="32" fill="#0F172A" />
          <Circle cx="109" cy="64" r="5" fill="#FFF" />
          <Circle cx="109" cy="64" r="2.5" fill="#0B1941" />
          <Circle cx="131" cy="64" r="5" fill="#FFF" />
          <Circle cx="131" cy="64" r="2.5" fill="#0B1941" />
          {/* Beak */}
          <Path d="M114 72 L144 77 L114 84 Z" fill="#FB923C" />
          {/* Flippers */}
          <Ellipse cx="72" cy="130" rx="12" ry="34" transform="rotate(18 72 130)" fill="#1E293B" />
          <Ellipse cx="168" cy="130" rx="12" ry="34" transform="rotate(-18 168 130)" fill="#1E293B" />
        </Svg>
      );

    case 'butterfly':
      return (
        <Svg viewBox="0 0 240 200" width="100%" height="100%">
          <Rect width="240" height="200" fill="#FFD1E3" />
          {/* Flower */}
          <Ellipse cx="120" cy="175" rx="68" ry="22" fill="#F472B6" />
          <Ellipse cx="120" cy="162" rx="30" ry="14" fill="#FACC15" />
          {/* Wings */}
          <Path d="M118 96 C62 34, 24 58, 42 108 C52 130, 88 126, 118 106 Z" fill="#F97316" stroke="#1E1B18" strokeWidth="6" />
          <Path d="M122 96 C178 34, 216 58, 198 108 C188 130, 152 126, 122 106 Z" fill="#F97316" stroke="#1E1B18" strokeWidth="6" />
          <Path d="M118 108 C72 114, 52 152, 84 162 C104 168, 116 144, 118 116 Z" fill="#FB923C" stroke="#1E1B18" strokeWidth="5" />
          <Path d="M122 108 C168 114, 188 152, 156 162 C136 168, 124 144, 122 116 Z" fill="#FB923C" stroke="#1E1B18" strokeWidth="5" />
          {/* Wing spots */}
          <Circle cx="52" cy="72" r="4" fill="#FFF" />
          <Circle cx="188" cy="72" r="4" fill="#FFF" />
          <Circle cx="46" cy="88" r="3.5" fill="#FFF" />
          <Circle cx="194" cy="88" r="3.5" fill="#FFF" />
          {/* Body */}
          <Ellipse cx="120" cy="108" rx="6" ry="30" fill="#1E1B18" />
          <Path d="M117 80 Q105 56 96 54 M123 80 Q135 56 144 54" stroke="#1E1B18" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </Svg>
      );

    case 'chameleon':
      return (
        <Svg viewBox="0 0 240 200" width="100%" height="100%">
          <Rect width="240" height="200" fill="#C2F2B4" />
          {/* Branch */}
          <Path d="M10 154 Q120 138 230 158" stroke="#92400E" strokeWidth="14" strokeLinecap="round" fill="none" />
          {/* Curled Tail */}
          <Path d="M62 124 C34 128, 30 100, 52 94 C68 90, 74 106, 62 112" stroke="#10B981" strokeWidth="12" fill="none" strokeLinecap="round" />
          {/* Body */}
          <Path d="M64 122 C76 74, 148 66, 178 96 C192 112, 180 138, 152 138 L78 136 Z" fill="#22C55E" />
          {/* Rainbow stripes */}
          <Path d="M92 84 L96 135 M115 76 L118 136 M138 78 L140 136" stroke="#06B6D4" strokeWidth="9" strokeLinecap="round" />
          <Circle cx="105" cy="102" r="7" fill="#FACC15" />
          <Circle cx="128" cy="100" r="7" fill="#FB923C" />
          {/* Turret eye */}
          <Circle cx="164" cy="96" r="14" fill="#84CC16" stroke="#15803D" strokeWidth="2.5" />
          <Circle cx="164" cy="96" r="6" fill="#FDE047" />
          <Circle cx="165" cy="96" r="3" fill="#0B1941" />
          {/* Smile */}
          <Path d="M168 116 Q180 120 186 112" stroke="#14532D" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* Legs */}
          <Path d="M96 134 L94 150 M144 134 L148 150" stroke="#16A34A" strokeWidth="8" strokeLinecap="round" />
        </Svg>
      );

    case 'gecko':
      return (
        <Svg viewBox="0 0 240 200" width="100%" height="100%">
          <Rect width="240" height="200" fill="#CAEFAB" />
          <Path d="M0 156 Q105 140 210 170 L210 200 L0 200 Z" fill="#78350F" opacity={0.7} />
          {/* Body */}
          <Path d="M36 146 C68 128, 108 106, 146 84 C172 68, 200 72, 206 88 C212 104, 186 114, 162 116 C126 120, 88 144, 48 156 Z" fill="#65A30D" />
          {/* Spots */}
          <Circle cx="110" cy="112" r="5" fill="#F97316" />
          <Circle cx="128" cy="102" r="6" fill="#F97316" />
          <Circle cx="146" cy="94" r="5" fill="#F97316" />
          <Circle cx="92" cy="124" r="4.5" fill="#F97316" />
          {/* Big eye */}
          <Circle cx="182" cy="84" r="10" fill="#FDE047" stroke="#365314" strokeWidth="2" />
          <Ellipse cx="182" cy="84" rx="3" ry="7" fill="#0B1941" />
          {/* Legs */}
          <Path d="M108 126 L102 146 M152 108 L158 134" stroke="#84CC16" strokeWidth="8" strokeLinecap="round" />
        </Svg>
      );

    default: {
      const paletteMap: Record<string, { bg: string; primary: string; secondary: string; accent: string }> = {
        tiger: { bg: '#FFEDD5', primary: '#F97316', secondary: '#1E293B', accent: '#FEF3C7' },
        giraffe: { bg: '#FEF3C7', primary: '#FBBF24', secondary: '#92400E', accent: '#FEF9C3' },
        cat: { bg: '#EDE9FE', primary: '#94A3B8', secondary: '#475569', accent: '#FBCFE8' },
        rabbit: { bg: '#F3E8FF', primary: '#F8FAFC', secondary: '#F472B6', accent: '#E2E8F0' },
        hamster: { bg: '#FEF3C7', primary: '#F59E0B', secondary: '#FFFBEB', accent: '#F472B6' },
        goldfish: { bg: '#E0F2FE', primary: '#FB923C', secondary: '#FACC15', accent: '#38BDF8' },
        horse: { bg: '#FEF9C3', primary: '#B45309', secondary: '#78350F', accent: '#FDE68A' },
        sheep: { bg: '#ECFCCB', primary: '#F8FAFC', secondary: '#334155', accent: '#E2E8F0' },
        pig: { bg: '#FCE7F3', primary: '#F9A8D4', secondary: '#EC4899', accent: '#FBCFE8' },
        chicken: { bg: '#FEF08A', primary: '#F59E0B', secondary: '#EF4444', accent: '#FFFBEB' },
        whale: { bg: '#BAE6FD', primary: '#0284C7', secondary: '#E0F2FE', accent: '#38BDF8' },
        octopus: { bg: '#CCFBF1', primary: '#EC4899', secondary: '#F472B6', accent: '#FDE047' },
        clownfish: { bg: '#BAE6FD', primary: '#F97316', secondary: '#FFFFFF', accent: '#0F172A' },
        'sea-turtle': { bg: '#CFFAFE', primary: '#16A34A', secondary: '#854D0E', accent: '#86EFAC' },
        owl: { bg: '#DCFCE7', primary: '#92400E', secondary: '#FDE047', accent: '#FEF3C7' },
        eagle: { bg: '#DBEAFE', primary: '#78350F', secondary: '#FFFFFF', accent: '#FACC15' },
        flamingo: { bg: '#FCE7F3', primary: '#FB7185', secondary: '#F43F5E', accent: '#0F172A' },
        honeybee: { bg: '#FEF9C3', primary: '#FACC15', secondary: '#1E293B', accent: '#E0F2FE' },
        ladybug: { bg: '#DCFCE7', primary: '#EF4444', secondary: '#1E293B', accent: '#86EFAC' },
        dragonfly: { bg: '#CCFBF1', primary: '#06B6D4', secondary: '#A5F3FC', accent: '#0F766E' },
        ant: { bg: '#FFEDD5', primary: '#9A3412', secondary: '#431407', accent: '#FED7AA' },
        tortoise: { bg: '#ECFCCB', primary: '#65A30D', secondary: '#854D0E', accent: '#D9F99D' },
        crocodile: { bg: '#D1FAE5', primary: '#15803D', secondary: '#84CC16', accent: '#FDE047' },
        iguana: { bg: '#DCFCE7', primary: '#22C55E', secondary: '#166534', accent: '#A3E635' },
      };
      const pal = paletteMap[keyName] || {
        bg: '#FEF3C7',
        primary: '#F97316',
        secondary: '#0B1941',
        accent: '#FDE68A',
      };
      return (
        <Svg viewBox="0 0 240 200" width="100%" height="100%">
          <Rect width="240" height="200" fill={pal.bg} />
          <Circle cx="120" cy="100" r="72" fill={pal.accent} opacity={0.55} />
          {/* Friendly stylized animal silhouette/face */}
          <Circle cx="82" cy="64" r="18" fill={pal.primary} />
          <Circle cx="158" cy="64" r="18" fill={pal.primary} />
          <Circle cx="82" cy="64" r="9" fill={pal.accent} />
          <Circle cx="158" cy="64" r="9" fill={pal.accent} />
          <Ellipse cx="120" cy="112" rx="58" ry="50" fill={pal.primary} />
          <Ellipse cx="120" cy="126" rx="34" ry="24" fill={pal.accent} />
          <Circle cx="98" cy="96" r="7" fill="#0B1941" />
          <Circle cx="100" cy="94" r="2.5" fill="#FFF" />
          <Circle cx="142" cy="96" r="7" fill="#0B1941" />
          <Circle cx="144" cy="94" r="2.5" fill="#FFF" />
          <Ellipse cx="120" cy="118" rx="9" ry="6" fill={pal.secondary} />
          <Path d="M108 132 Q120 142 132 132" stroke={pal.secondary} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </Svg>
      );
    }
  }
};

>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
export const AnimalArtwork: React.FC<AnimalArtworkProps> = ({
  animal,
  variant = 'portrait',
  height = 310,
}) => {
  const cat = CATEGORIES.find((c) => c.id === animal.categoryId);

  if (variant === 'habitat') {
    return (
      <View style={[styles.habitatCard, { height, backgroundColor: cat?.cardBg || '#FFF3D1' }]}>
<<<<<<< HEAD
        {animal.photoAsset && (
          <Image
            source={animal.photoAsset}
            style={styles.habitatBgImage}
            resizeMode="cover"
            blurRadius={12}
          />
        )}
        <View style={[styles.habitatOverlay, { backgroundColor: `${cat?.cardBg || '#FFF3D1'}CC` }]} />
        <View style={styles.habitatContent}>
          <View style={styles.habitatBadge}>
            <Text style={styles.habitatBadgeText}>Habitat & Fun Facts</Text>
          </View>
          <Text style={styles.habitatTitle}>{animal.habitat}</Text>
          <Text style={styles.habitatSub}>
            {animal.diet} · Lifespan {animal.lifespan}
          </Text>
          <View style={styles.factsBox}>
            {animal.funFacts.map((fact, idx) => (
              <Text key={idx} style={styles.factLine}>
                • {fact}
              </Text>
            ))}
          </View>
=======
        <View style={styles.habitatBadge}>
          <Text style={styles.habitatBadgeText}>Habitat & Fun Facts</Text>
        </View>
        <Text style={styles.habitatTitle}>{animal.habitat}</Text>
        <Text style={styles.habitatSub}>
          {animal.diet} · Lifespan {animal.lifespan}
        </Text>
        <View style={styles.factsBox}>
          {animal.funFacts.map((fact, idx) => (
            <Text key={idx} style={styles.factLine}>
              • {fact}
            </Text>
          ))}
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.frame, { height, backgroundColor: cat?.cardBg || '#FFF8E6' }]}>
<<<<<<< HEAD
      {animal.photoAsset && (
=======
      {animal.photoAsset ? (
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
        <Image
          source={animal.photoAsset}
          style={[
            styles.image,
            variant === 'closeup' && styles.closeupTransform,
          ]}
          resizeMode="cover"
        />
<<<<<<< HEAD
=======
      ) : (
        <View style={[styles.svgWrap, variant === 'closeup' && styles.closeupTransform]}>
          <VectorCreature keyName={animal.illustrationKey} />
        </View>
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
      )}
      {variant === 'closeup' && (
        <View style={styles.captionOverlay}>
          <Text style={styles.captionTitle}>{animal.gallery[1]?.title}</Text>
          <Text style={styles.captionSub}>{animal.gallery[1]?.caption}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
<<<<<<< HEAD
=======
  svgWrap: {
    width: '100%',
    height: '100%',
  },
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
  closeupTransform: {
    transform: [{ scale: 1.24 }],
  },
  captionOverlay: {
    position: 'absolute',
    left: 14,
    right: 78,
    bottom: 24,
    backgroundColor: 'rgba(255,253,245,0.92)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  captionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0B1941',
  },
  captionSub: {
    fontSize: 12,
    color: '#3D4B6E',
    marginTop: 2,
  },
  habitatCard: {
    width: '100%',
    borderRadius: 24,
<<<<<<< HEAD
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  habitatBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    opacity: 0.4,
  },
  habitatOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  habitatContent: {
=======
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
    padding: 20,
    justifyContent: 'center',
  },
  habitatBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFDF5',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginBottom: 10,
  },
  habitatBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0B1941',
  },
  habitatTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0B1941',
  },
  habitatSub: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3D4B6E',
    marginTop: 4,
    marginBottom: 14,
  },
  factsBox: {
<<<<<<< HEAD
    backgroundColor: 'rgba(255,255,255,0.88)',
=======
    backgroundColor: 'rgba(255,255,255,0.75)',
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  factLine: {
    fontSize: 13,
    lineHeight: 18,
    color: '#0B1941',
    fontWeight: '600',
  },
});

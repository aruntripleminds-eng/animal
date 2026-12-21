import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { AnimalItem } from '../types/animal';
import { CATEGORIES } from '../data/animalsData';

interface AnimalArtworkProps {
  animal: AnimalItem;
  variant?: 'portrait' | 'closeup' | 'habitat';
  width?: number | string;
  height?: number;
}

export const AnimalArtwork: React.FC<AnimalArtworkProps> = ({
  animal,
  variant = 'portrait',
  height = 310,
}) => {
  const cat = CATEGORIES.find((c) => c.id === animal.categoryId);

  if (variant === 'habitat') {
    return (
      <View style={[styles.habitatCard, { height, backgroundColor: cat?.cardBg || '#FFF3D1' }]}>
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
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.frame, { height, backgroundColor: cat?.cardBg || '#FFF8E6' }]}>
      {animal.photoAsset && (
        <Image
          source={animal.photoAsset}
          style={[
            styles.image,
            variant === 'closeup' && styles.closeupTransform,
          ]}
          resizeMode="cover"
        />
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
    backgroundColor: 'rgba(255,255,255,0.88)',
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

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
  ViewToken,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ArrowUpDown,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  Drumstick,
  Heart,
  MapPin,
  MessageCircle,
  PawPrint,
  Share2,
  Volume2,
} from 'lucide-react-native';
import { AppHeader } from '../components/AppHeader';
import { AnimalArtwork } from '../components/AnimalArtwork';
import { SunburstRays } from '../components/Decorations';
import { CategoryPickerModal, CommentsModal, ShareModal } from '../components/Modals';
import { ANIMALS, CATEGORIES } from '../data/animalsData';
import { useApp } from '../context/AppContext';
import { triggerAnimalAudioNative } from '../utils/audio';
import { AnimalItem, CategoryId, RootStackParamList } from '../types/animal';

type Props = NativeStackScreenProps<RootStackParamList, 'AnimalDiscovery'>;

const AnimalSlideCard: React.FC<{
  animal: AnimalItem;
<<<<<<< HEAD
  isLast: boolean;
=======
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
  cardHeight: number;
  cardWidth: number;
  onOpenComments: (animal: AnimalItem) => void;
  onOpenShare: (animal: AnimalItem) => void;
<<<<<<< HEAD
}> = ({ animal, isLast, cardHeight, cardWidth, onOpenComments, onOpenShare }) => {
=======
}> = ({ animal, cardHeight, cardWidth, onOpenComments, onOpenShare }) => {
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
  const { likedIds, savedIds, toggleLike, toggleSave, settings } = useApp();
  const slides = animal.gallery;
  const loopedSlides = useMemo(() => [...slides, slides[0]], [slides]);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const galleryScrollRef = useRef<ScrollView>(null);
  const slidePosRef = useRef(0);
  const wrapTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isLiked = likedIds.includes(animal.id);
  const isSaved = savedIds.includes(animal.id);
  const displayName = animal.translations[settings.language];
  const photoHeight = Math.max(210, cardHeight - 178);

  useEffect(() => {
    if (wrapTimeoutRef.current) {
      clearTimeout(wrapTimeoutRef.current);
      wrapTimeoutRef.current = null;
    }
    slidePosRef.current = 0;
    setGalleryIndex(0);
    galleryScrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [animal.id]);

  useEffect(() => {
    const timer = setInterval(() => {
      const nextPos = slidePosRef.current + 1;
      slidePosRef.current = nextPos;
      galleryScrollRef.current?.scrollTo({ x: nextPos * cardWidth, animated: true });
      setGalleryIndex(nextPos % slides.length);

      if (nextPos >= slides.length) {
        if (wrapTimeoutRef.current) clearTimeout(wrapTimeoutRef.current);
        wrapTimeoutRef.current = setTimeout(() => {
          slidePosRef.current = 0;
          galleryScrollRef.current?.scrollTo({ x: 0, animated: false });
        }, 450);
      }
    }, 3000);

    return () => {
      clearInterval(timer);
      if (wrapTimeoutRef.current) {
        clearTimeout(wrapTimeoutRef.current);
        wrapTimeoutRef.current = null;
      }
    };
  }, [cardWidth, slides.length]);

  const handlePlaySound = () => {
<<<<<<< HEAD
    triggerAnimalAudioNative(animal.id, displayName, {
=======
    triggerAnimalAudioNative(displayName, animal.soundType, {
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
      globalMuted: settings.globalMuted,
      namePronunciation: settings.namePronunciation,
      animalSounds: settings.animalSounds,
      language: settings.language,
    });
  };

  return (
    <View style={[styles.feedItem, { height: cardHeight }]}>
      {/* Main Responsive Animal Gallery Card */}
      <View style={[styles.photoCard, { width: cardWidth, height: photoHeight }]}>
        <ScrollView
          ref={galleryScrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e: { nativeEvent: { contentOffset: { x: number } } }) => {
            const rawIdx = Math.round(e.nativeEvent.contentOffset.x / cardWidth);
            if (rawIdx >= slides.length) {
              slidePosRef.current = 0;
              setGalleryIndex(0);
              galleryScrollRef.current?.scrollTo({ x: 0, animated: false });
            } else {
              slidePosRef.current = rawIdx;
              setGalleryIndex(Math.max(0, rawIdx));
            }
          }}
        >
          {loopedSlides.map((slide, idx) => (
            <View key={`${slide.id}-${idx}`} style={{ width: cardWidth, height: photoHeight }}>
              <AnimalArtwork animal={animal} variant={slide.variant} height={photoHeight} />
            </View>
          ))}
        </ScrollView>

        {/* Top-left 1 / 3 badge */}
        <View style={styles.galleryCounterPill}>
          <Text style={styles.galleryCounterText}>
            {galleryIndex + 1} / {slides.length}
          </Text>
        </View>

        {/* Right-side floating action stack */}
        <View style={styles.floatingActions}>
          <TouchableOpacity
            onPress={() => toggleLike(animal.id)}
            style={styles.actionTile}
            activeOpacity={0.8}
          >
            <Heart
              size={20}
              color={isLiked ? '#EF4444' : '#0B1941'}
              fill={isLiked ? '#EF4444' : 'transparent'}
              strokeWidth={2.3}
            />
            <Text style={styles.actionLabel}>{isLiked ? 'Liked' : 'Like'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onOpenComments(animal)}
            style={styles.actionTile}
            activeOpacity={0.8}
          >
            <MessageCircle size={20} color="#0B1941" strokeWidth={2.3} />
            <Text style={styles.actionLabel}>Comment</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => toggleSave(animal.id)}
            style={styles.actionTile}
            activeOpacity={0.8}
          >
            <Bookmark
              size={20}
              color={isSaved ? '#FF6B00' : '#0B1941'}
              fill={isSaved ? '#FFC82C' : 'transparent'}
              strokeWidth={2.3}
            />
            <Text style={styles.actionLabel}>{isSaved ? 'Saved' : 'Save'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onOpenShare(animal)}
            style={styles.actionTile}
            activeOpacity={0.8}
          >
            <Share2 size={20} color="#0B1941" strokeWidth={2.3} />
            <Text style={styles.actionLabel}>Share</Text>
          </TouchableOpacity>
        </View>

        {/* Bottom centered 3 dots */}
        <View style={styles.galleryDots}>
          {slides.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.galleryDot,
                idx === galleryIndex ? styles.galleryDotActive : styles.galleryDotInactive,
              ]}
            />
          ))}
        </View>
      </View>

      {/* Tightly Aligned Details Block */}
      <View style={styles.detailsBlock}>
        <View style={styles.nameSection}>
          <View style={styles.nameRow}>
            <SunburstRays side="left" size={20} />
            <Text style={styles.animalName} numberOfLines={1}>
              {displayName}
            </Text>
            <TouchableOpacity onPress={handlePlaySound} style={styles.speakerCircle} activeOpacity={0.8}>
              <Volume2 size={18} color="#0B1941" strokeWidth={2.5} />
            </TouchableOpacity>
            <SunburstRays side="right" size={20} />
          </View>
          <Text style={styles.tagline} numberOfLines={2}>
            {animal.tagline}
          </Text>
        </View>

        {/* 3 Pastel Yellow Metadata Pills */}
        <View style={styles.pillsRow}>
          <View style={styles.metaPill}>
            <PawPrint size={13} color="#0B1941" />
            <Text style={styles.metaPillText}>{animal.categoryLabel}</Text>
          </View>
          <View style={styles.metaPill}>
            <MapPin size={13} color="#0B1941" />
            <Text style={styles.metaPillText}>{animal.habitat}</Text>
          </View>
          <View style={styles.metaPill}>
            <Drumstick size={13} color="#0B1941" />
            <Text style={styles.metaPillText}>{animal.diet}</Text>
          </View>
        </View>

        {/* Vertical Swipe Hint */}
<<<<<<< HEAD
        {!isLast && (
          <View style={styles.swipeHintRow}>
            <ArrowUpDown size={14} color="#0B1941" />
            <Text style={styles.swipeHintText}>Swipe up or down for animals</Text>
          </View>
        )}
=======
        <View style={styles.swipeHintRow}>
          <ArrowUpDown size={14} color="#0B1941" />
          <Text style={styles.swipeHintText}>Swipe up or down for animals</Text>
        </View>
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
      </View>
    </View>
  );
};

export const AnimalDiscoveryScreen: React.FC<Props> = ({ route, navigation }) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [feedHeight, setFeedHeight] = useState(Math.max(460, windowHeight - 140));
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>(route.params.categoryId);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [commentAnimal, setCommentAnimal] = useState<AnimalItem | null>(null);
  const [shareAnimal, setShareAnimal] = useState<AnimalItem | null>(null);

  const listRef = useRef<FlatList<AnimalItem>>(null);
  const cardWidth = Math.max(280, windowWidth - 28);

  const categoryAnimals = useMemo(
    () => ANIMALS.filter((a) => a.categoryId === selectedCategory),
    [selectedCategory]
  );

  const initialIndex = useMemo(() => {
    if (!route.params.initialAnimalId) return 0;
    const found = categoryAnimals.findIndex((a) => a.id === route.params.initialAnimalId);
    return found >= 0 ? found : 0;
  }, [categoryAnimals, route.params.initialAnimalId]);

  const currentCat = CATEGORIES.find((c) => c.id === selectedCategory);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setActiveIndex(viewableItems[0].index);
      }
    }
  ).current;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <AppHeader announceText={currentCat?.name} />

      {/* Centered, Balanced Sub-header Bar */}
      <View style={styles.subHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ChevronLeft size={24} color="#0B1941" strokeWidth={2.8} />
        </TouchableOpacity>
        <View style={styles.subDivider} />
        <TouchableOpacity
          onPress={() => setPickerOpen(true)}
          style={styles.categoryDropdown}
          activeOpacity={0.75}
        >
          <Text style={styles.categoryDropdownText} numberOfLines={1}>
            {currentCat?.name}
          </Text>
          <ChevronDown size={20} color="#0B1941" strokeWidth={2.8} />
        </TouchableOpacity>
        <View style={styles.subDivider} />
        <View style={styles.counterPill}>
          <Text style={styles.counterPillText}>
            {activeIndex + 1} of {categoryAnimals.length}
          </Text>
        </View>
      </View>

      {/* Measured Continuous Vertical Scrolling List */}
      <View
        style={styles.feedWrap}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 200) setFeedHeight(h);
        }}
      >
        <FlatList
          ref={listRef}
          data={categoryAnimals}
          keyExtractor={(item: AnimalItem) => item.id}
          pagingEnabled
          snapToInterval={feedHeight}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          initialScrollIndex={initialIndex}
          getItemLayout={(_: unknown, index: number) => ({
            length: feedHeight,
            offset: feedHeight * index,
            index,
          })}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
<<<<<<< HEAD
          renderItem={({ item, index }: { item: AnimalItem; index: number }) => (
            <AnimalSlideCard
              animal={item}
              isLast={index === categoryAnimals.length - 1}
=======
          renderItem={({ item }: { item: AnimalItem }) => (
            <AnimalSlideCard
              animal={item}
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
              cardHeight={feedHeight}
              cardWidth={cardWidth}
              onOpenComments={setCommentAnimal}
              onOpenShare={setShareAnimal}
            />
          )}
        />
      </View>

      <CategoryPickerModal
        visible={pickerOpen}
        selectedId={selectedCategory}
        onSelect={(id) => {
          setSelectedCategory(id);
          setActiveIndex(0);
          listRef.current?.scrollToOffset({ offset: 0, animated: false });
        }}
        onClose={() => setPickerOpen(false)}
      />

      <CommentsModal
        visible={Boolean(commentAnimal)}
        animal={commentAnimal}
        onClose={() => setCommentAnimal(null)}
      />

      <ShareModal
        visible={Boolean(shareAnimal)}
        animal={shareAnimal}
        onClose={() => setShareAnimal(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFDF5',
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subDivider: {
    width: 1.5,
    height: 20,
    backgroundColor: '#F1D47B',
  },
  categoryDropdown: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  categoryDropdownText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0B1941',
  },
  counterPill: {
    backgroundColor: '#FFE89E',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  counterPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0B1941',
  },
  feedWrap: {
    flex: 1,
  },
  feedItem: {
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 10,
    alignItems: 'center',
  },
  photoCard: {
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F3EFE4',
  },
  galleryCounterPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(255,253,245,0.92)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
  },
  galleryCounterText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0B1941',
  },
  floatingActions: {
    position: 'absolute',
    right: 10,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    gap: 7,
  },
  actionTile: {
    width: 56,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,253,245,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  actionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0B1941',
  },
  galleryDots: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  galleryDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  galleryDotActive: {
    backgroundColor: '#FFFFFF',
  },
  galleryDotInactive: {
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  detailsBlock: {
    width: '100%',
    paddingTop: 10,
    alignItems: 'center',
    gap: 8,
  },
  nameSection: {
    alignItems: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  animalName: {
    fontSize: 30,
    fontWeight: '900',
    color: '#0B1941',
  },
  speakerCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFC82C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagline: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3D4B6E',
    marginTop: 2,
    textAlign: 'center',
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFE89E',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  metaPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0B1941',
  },
  swipeHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  swipeHintText: {
    fontSize: 13,
    fontStyle: 'italic',
    fontWeight: '600',
    color: '#3D4B6E',
  },
});

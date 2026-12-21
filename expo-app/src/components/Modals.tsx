import React, { useState } from 'react';
import {
  Alert,
  FlatList,
<<<<<<< HEAD
  Image,
=======
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Lock, Search, Share2, X } from 'lucide-react-native';
import { AnimalComment, AnimalItem, AppLanguage, CategoryId } from '../types/animal';
import { ANIMALS, CATEGORIES, LANGUAGE_LABELS } from '../data/animalsData';
import { useApp } from '../context/AppContext';

export const CommentsModal: React.FC<{
  visible: boolean;
  animal: AnimalItem | null;
  onClose: () => void;
}> = ({ visible, animal, onClose }) => {
  const { commentsByAnimal, addComment, settings } = useApp();
  const [author, setAuthor] = useState('');
  const [text, setText] = useState('');

  if (!animal) return null;
  const comments = commentsByAnimal[animal.id] || [];

  const handleSubmit = () => {
    if (!text.trim()) return;
    const ok = addComment(animal.id, author, text);
    if (ok) {
      setText('');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>
              Comments on {animal.translations[settings.language]} ({comments.length})
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color="#0B1941" />
            </TouchableOpacity>
          </View>

          {!settings.parentalControls.allowComments ? (
            <View style={styles.blockedNotice}>
              <Lock size={28} color="#7C3AED" />
              <Text style={styles.blockedTitle}>Comments turned off</Text>
              <Text style={styles.blockedText}>
                A parent disabled commenting in Settings → Parental controls.
              </Text>
            </View>
          ) : (
            <>
              <FlatList
                data={comments}
                keyExtractor={(item: AnimalComment) => item.id}
                style={styles.commentList}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>
                    No comments yet. Be the first explorer to share a note!
                  </Text>
                }
                renderItem={({ item }: { item: AnimalComment }) => (
                  <View style={styles.commentCard}>
                    <View style={styles.commentMeta}>
                      <Text style={styles.commentAuthor}>{item.author}</Text>
                      <Text style={styles.commentTime}>{item.createdAt}</Text>
                    </View>
                    <Text style={styles.commentBody}>{item.text}</Text>
                  </View>
                )}
              />

              <View style={styles.commentComposer}>
                <TextInput
                  placeholder="Your name (optional)"
                  placeholderTextColor="#64748B"
                  value={author}
                  onChangeText={setAuthor}
                  style={styles.nameInput}
                />
                <View style={styles.inputRow}>
                  <TextInput
                    placeholder={`Write something fun about ${animal.name}...`}
                    placeholderTextColor="#64748B"
                    value={text}
                    onChangeText={setText}
                    style={styles.commentInput}
                  />
                  <TouchableOpacity onPress={handleSubmit} style={styles.sendBtn}>
                    <Text style={styles.sendBtnText}>Post</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export const ShareModal: React.FC<{
  visible: boolean;
  animal: AnimalItem | null;
  onClose: () => void;
}> = ({ visible, animal, onClose }) => {
  const { settings } = useApp();
  if (!animal) return null;

  const translatedName = animal.translations[settings.language];

  const handleNativeShare = async () => {
    try {
      await Share.share({
        message: `${translatedName} (${animal.categoryLabel}) — ${animal.tagline}. Habitat: ${animal.habitat}. Fun fact: ${animal.funFacts[0]}`,
        title: `Meet ${translatedName}!`,
      });
    } catch {
      Alert.alert('Shared!', `${translatedName} card is ready to share.`);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.centerBackdrop}>
        <View style={styles.dialog}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Share {translatedName}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color="#0B1941" />
            </TouchableOpacity>
          </View>

          {!settings.parentalControls.allowSharing ? (
            <View style={styles.blockedNotice}>
              <Lock size={28} color="#7C3AED" />
              <Text style={styles.blockedTitle}>Sharing turned off</Text>
              <Text style={styles.blockedText}>
                Sharing is managed by a parent in Settings → Parental controls.
              </Text>
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              <View style={styles.sharePreviewCard}>
                <Text style={styles.shareCardTitle}>{translatedName}</Text>
                <Text style={styles.shareCardSub}>{animal.tagline}</Text>
                <Text style={styles.shareCardFact}>{animal.funFacts[0]}</Text>
              </View>
              <TouchableOpacity onPress={handleNativeShare} style={styles.primaryOrangeBtn}>
                <Share2 size={18} color="#FFFFFF" />
                <Text style={styles.primaryOrangeBtnText}>Share with Family & Friends</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

export const CategoryPickerModal: React.FC<{
  visible: boolean;
  selectedId: CategoryId;
  onSelect: (id: CategoryId) => void;
  onClose: () => void;
}> = ({ visible, selectedId, onSelect, onClose }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.centerBackdrop}>
      <View style={styles.dialog}>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Switch Category</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={20} color="#0B1941" />
          </TouchableOpacity>
        </View>
        <View style={{ gap: 8 }}>
          {CATEGORIES.map((cat) => {
            const active = cat.id === selectedId;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => {
                  onSelect(cat.id);
                  onClose();
                }}
                style={[styles.pickerRow, active && { backgroundColor: cat.cardBg }]}
              >
                <Text style={styles.pickerRowText}>{cat.name}</Text>
                {active && <Check size={18} color="#0B1941" />}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  </Modal>
);

export const SearchFilterModal: React.FC<{
  visible: boolean;
  onSelectAnimal: (animal: AnimalItem) => void;
  onClose: () => void;
}> = ({ visible, onSelectAnimal, onClose }) => {
  const { settings } = useApp();
  const [query, setQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<string>('All');

  const diets = ['All', 'Herbivore', 'Carnivore', 'Omnivore', 'Insectivore'];

  const results = ANIMALS.filter((a) => {
    const matchesDiet = dietFilter === 'All' || a.diet === dietFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.translations[settings.language].toLowerCase().includes(q) ||
      a.habitat.toLowerCase().includes(q) ||
      a.categoryLabel.toLowerCase().includes(q);
    return matchesDiet && matchesQuery;
  });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { maxHeight: '85%' }]}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Search & Filter Animals</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color="#0B1941" />
            </TouchableOpacity>
          </View>

          <View style={styles.searchBox}>
            <Search size={18} color="#64748B" />
            <TextInput
              placeholder="Search name, habitat, or category..."
              placeholderTextColor="#64748B"
              value={query}
              onChangeText={setQuery}
              style={styles.searchInput}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 42, marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {diets.map((diet) => (
                <TouchableOpacity
                  key={diet}
                  onPress={() => setDietFilter(diet)}
                  style={[
                    styles.dietChip,
                    dietFilter === diet && { backgroundColor: '#FF6B00' },
                  ]}
                >
                  <Text
                    style={[
                      styles.dietChipText,
                      dietFilter === diet && { color: '#FFFFFF' },
                    ]}
                  >
                    {diet}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <FlatList
            data={results}
            keyExtractor={(item: AnimalItem) => item.id}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No matching animals found. Try another search!</Text>
            }
            renderItem={({ item }: { item: AnimalItem }) => (
              <TouchableOpacity
                onPress={() => {
                  onSelectAnimal(item);
                  onClose();
                }}
                style={styles.searchResultRow}
              >
<<<<<<< HEAD
                {item.photoAsset && (
                  <Image
                    source={item.photoAsset}
                    style={styles.searchResultThumb}
                    resizeMode="cover"
                  />
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.searchResultName} numberOfLines={1}>
                    {item.translations[settings.language]}
                  </Text>
                  <Text style={styles.searchResultSub} numberOfLines={1}>
=======
                <View>
                  <Text style={styles.searchResultName}>{item.translations[settings.language]}</Text>
                  <Text style={styles.searchResultSub}>
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
                    {item.categoryLabel} · {item.habitat} · {item.diet}
                  </Text>
                </View>
                <Text style={styles.openLink}>Open</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );
};

export const SettingsDetailModal: React.FC<{
  activePanel: 'language' | 'parental' | 'screentime' | 'help' | 'privacy' | null;
  onClose: () => void;
  onReplayWelcome: () => void;
}> = ({ activePanel, onClose, onReplayWelcome }) => {
  const { settings, updateSettings, updateParentalControls, updateScreenTimeLimit, resetUsedScreenTime } = useApp();

  if (!activePanel) return null;

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem}s`;
  };

  return (
    <Modal visible={Boolean(activePanel)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.centerBackdrop}>
        <View style={styles.dialog}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>
              {activePanel === 'language' && 'Choose Language'}
              {activePanel === 'parental' && 'Parental Controls'}
              {activePanel === 'screentime' && 'Daily Screen Time'}
              {activePanel === 'help' && 'Help & Support'}
              {activePanel === 'privacy' && 'Privacy Policy'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color="#0B1941" />
            </TouchableOpacity>
          </View>

          {activePanel === 'language' && (
            <View style={{ gap: 8 }}>
              {(Object.keys(LANGUAGE_LABELS) as AppLanguage[]).map((lang) => {
                const info = LANGUAGE_LABELS[lang];
                const selected = settings.language === lang;
                return (
                  <TouchableOpacity
                    key={lang}
                    onPress={() => {
                      updateSettings({ language: lang });
                      onClose();
                    }}
                    style={[styles.pickerRow, selected && { backgroundColor: '#FFE89E' }]}
                  >
                    <Text style={styles.pickerRowText}>
                      {info.name} ({info.native})
                    </Text>
                    {selected && <Check size={18} color="#0B1941" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {activePanel === 'parental' && (
            <View style={{ gap: 14 }}>
              <View style={styles.toggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.toggleLabel}>Allow Comments</Text>
                  <Text style={styles.toggleSub}>Let explorers write notes on animals</Text>
                </View>
                <Switch
                  value={settings.parentalControls.allowComments}
                  onValueChange={(val: boolean) => updateParentalControls({ allowComments: val })}
                  trackColor={{ true: '#FF6B00', false: '#CBD5E1' }}
                />
              </View>
              <View style={styles.toggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.toggleLabel}>Allow Sharing</Text>
                  <Text style={styles.toggleSub}>Enable share cards with family</Text>
                </View>
                <Switch
                  value={settings.parentalControls.allowSharing}
                  onValueChange={(val: boolean) => updateParentalControls({ allowSharing: val })}
                  trackColor={{ true: '#FF6B00', false: '#CBD5E1' }}
                />
              </View>
            </View>
          )}

          {activePanel === 'screentime' && (
            <View style={{ gap: 12 }}>
              <View style={styles.sharePreviewCard}>
                <Text style={styles.toggleSub}>Today’s exploration time</Text>
                <Text style={styles.shareCardTitle}>{formatDuration(settings.screenTime.usedSecondsToday)}</Text>
              </View>
              <Text style={styles.toggleLabel}>Daily Limit</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {[0, 15, 30, 45, 60].map((mins) => {
                  const active = settings.screenTime.dailyLimitMinutes === mins;
                  return (
                    <TouchableOpacity
                      key={mins}
                      onPress={() => updateScreenTimeLimit(mins)}
                      style={[styles.dietChip, active && { backgroundColor: '#FF6B00' }]}
                    >
                      <Text style={[styles.dietChipText, active && { color: '#FFFFFF' }]}>
                        {mins === 0 ? 'Unlimited' : `${mins} min`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TouchableOpacity onPress={resetUsedScreenTime} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>Reset Today’s Timer</Text>
              </TouchableOpacity>
            </View>
          )}

          {activePanel === 'help' && (
            <View style={{ gap: 12 }}>
              <Text style={styles.commentBody}>
                • Tap any category on Categories to open a continuous vertical animal feed.
              </Text>
              <Text style={styles.commentBody}>
                • Swipe left or right on an animal photo to inspect all 3 gallery cards.
              </Text>
              <Text style={styles.commentBody}>
                • Tap the yellow speaker button next to any animal name to hear its sound and pronunciation.
              </Text>
              <TouchableOpacity
                onPress={() => {
                  onClose();
                  onReplayWelcome();
                }}
                style={styles.primaryOrangeBtn}
              >
                <Text style={styles.primaryOrangeBtnText}>Replay Welcome Screen</Text>
              </TouchableOpacity>
            </View>
          )}

          {activePanel === 'privacy' && (
            <View style={{ gap: 10 }}>
              <Text style={styles.commentBody}>
                Animal Names Generator stores likes, saved favorites, comments, and learning preferences locally on your device using private storage.
              </Text>
              <Text style={styles.commentBody}>
                No personal data, location, or microphone recordings are collected or shared externally.
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 25, 65, 0.45)',
    justifyContent: 'flex-end',
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 25, 65, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: '#FFFDF5',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    maxHeight: '78%',
  },
  dialog: {
    backgroundColor: '#FFFDF5',
    borderRadius: 24,
    padding: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0B1941',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F3EFE4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentList: {
    maxHeight: 280,
    marginBottom: 12,
  },
  commentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F1E9D4',
  },
  commentMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0B1941',
  },
  commentTime: {
    fontSize: 11,
    color: '#64748B',
  },
  commentBody: {
    fontSize: 14,
    lineHeight: 20,
    color: '#3D4B6E',
  },
  commentComposer: {
    gap: 8,
  },
  nameInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E5DEC9',
    color: '#0B1941',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E5DEC9',
    color: '#0B1941',
  },
  sendBtn: {
    backgroundColor: '#FF6B00',
    borderRadius: 14,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  blockedNotice: {
    alignItems: 'center',
    padding: 20,
    gap: 8,
  },
  blockedTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0B1941',
  },
  blockedText: {
    fontSize: 13,
    textAlign: 'center',
    color: '#3D4B6E',
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748B',
    paddingVertical: 20,
  },
  sharePreviewCard: {
    backgroundColor: '#FFF5D6',
    borderRadius: 18,
    padding: 16,
  },
  shareCardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0B1941',
  },
  shareCardSub: {
    fontSize: 13,
    color: '#3D4B6E',
    marginTop: 2,
  },
  shareCardFact: {
    fontSize: 13,
    color: '#0B1941',
    marginTop: 8,
    fontWeight: '600',
  },
  primaryOrangeBtn: {
    backgroundColor: '#FF6B00',
    borderRadius: 18,
    paddingVertical: 13,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryOrangeBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  secondaryBtn: {
    backgroundColor: '#F3EFE4',
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#0B1941',
    fontWeight: '700',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#FFF8E6',
  },
  pickerRowText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0B1941',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5DEC9',
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0B1941',
  },
  dietChip: {
    backgroundColor: '#FFEFAA',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  dietChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0B1941',
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
<<<<<<< HEAD
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9D4',
  },
  searchResultThumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3EFE4',
  },
=======
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9D4',
  },
>>>>>>> 8acc552f8500149253f15a8fcaac525080d231cc
  searchResultName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0B1941',
  },
  searchResultSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  openLink: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FF6B00',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0B1941',
  },
  toggleSub: {
    fontSize: 12,
    color: '#3D4B6E',
  },
});

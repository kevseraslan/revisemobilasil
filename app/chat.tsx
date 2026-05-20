import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, SafeAreaView, Keyboard
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { apiService } from '../services/api';

interface Message {
  id: string;
  content: string;
  is_ai: boolean;
  created_at: string;
}

const QUICK_PROMPTS = [
  '📐 Türev nedir?',
  '🧬 Mitoz bölünme',
  '⚗️ Periyodik tablo',
  '📚 ReviseMe nedir?',
];

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const res = await apiService.getChatHistory();
      if (res.success && res.messages.length > 0) {
        setMessages(res.messages.map((m: any) => ({ ...m, id: String(m.id) })));
      }
    } catch (e) {
      // sessizce geç
    } finally {
      setHistoryLoading(false);
    }
  };

  const sendMessage = async (text?: string) => {
    const content = (text || input).trim();
    if (!content || loading) return;

    Keyboard.dismiss();
    setInput('');

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      content,
      is_ai: false,
      created_at: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    // Yapay yükleme mesajı
    const loadingId = `loading-${Date.now()}`;
    const loadingMsg: Message = { id: loadingId, content: '...', is_ai: true, created_at: '' };
    setMessages(prev => [...prev, loadingMsg]);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      const res = await apiService.sendChatMessage(content);
      setMessages(prev => {
        const filtered = prev.filter(m => m.id !== loadingId);
        const aiMsg: Message = {
          id: `ai-${Date.now()}`,
          content: res.response || 'Yanıt alınamadı.',
          is_ai: true,
          created_at: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        };
        return [...filtered, aiMsg];
      });
    } catch (e) {
      setMessages(prev => {
        const filtered = prev.filter(m => m.id !== loadingId);
        const errMsg: Message = {
          id: `err-${Date.now()}`,
          content: 'Bağlantı hatası oluştu. Lütfen tekrar dene.',
          is_ai: true,
          created_at: '',
        };
        return [...filtered, errMsg];
      });
    } finally {
      setLoading(false);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    if (item.content === '...') {
      return (
        <View style={styles.aiRow}>
          <View style={styles.aiBotIcon}>
            <MaterialCommunityIcons name="robot-excited" size={18} color="#cdbdff" />
          </View>
          <View style={[styles.aiBubble, styles.loadingBubble]}>
            <View style={styles.dotRow}>
              <View style={[styles.dot, { backgroundColor: '#cdbdff' }]} />
              <View style={[styles.dot, { backgroundColor: '#9c7fd4', marginHorizontal: 4 }]} />
              <View style={[styles.dot, { backgroundColor: '#7c4dff' }]} />
            </View>
          </View>
        </View>
      );
    }

    if (!item.is_ai) {
      return (
        <View style={styles.userRow}>
          <LinearGradient colors={['#7c4dff', '#5635b5']} style={styles.userBubble}>
            <Text style={styles.userText}>{item.content}</Text>
          </LinearGradient>
          {item.created_at ? <Text style={styles.timeText}>{item.created_at}</Text> : null}
        </View>
      );
    }

    return (
      <View style={styles.aiRow}>
        <View style={styles.aiBotIcon}>
          <MaterialCommunityIcons name="robot-excited" size={18} color="#cdbdff" />
        </View>
        <View style={styles.aiBubbleWrapper}>
          <View style={styles.aiBubble}>
            <Text style={styles.aiText}>{item.content}</Text>
          </View>
          {item.created_at ? <Text style={styles.timeTextAI}>{item.created_at}</Text> : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />

      {/* Header */}
      <LinearGradient colors={['#1a1a2e', '#0e0e1a']} style={styles.header}>
        <View style={styles.headerLeft}>
          <LinearGradient colors={['#7c4dff', '#5635b5']} style={styles.headerIcon}>
            <MaterialCommunityIcons name="robot-excited" size={22} color="#fff" />
          </LinearGradient>
          <View>
            <Text style={styles.headerTitle}>Akıllı Asistan</Text>
            <View style={styles.onlineBadge}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>Çevrimiçi</Text>
            </View>
          </View>
        </View>
        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>EduAI</Text>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* Chat List */}
        {historyLoading ? (
          <View style={styles.centerLoader}>
            <ActivityIndicator size="large" color="#7c4dff" />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={item => item.id}
            renderItem={renderMessage}
            contentContainerStyle={[
              styles.chatContent,
              messages.length === 0 && styles.chatContentEmpty,
            ]}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <LinearGradient colors={['rgba(124,77,255,0.15)', 'rgba(124,77,255,0.05)']} style={styles.emptyIcon}>
                  <MaterialCommunityIcons name="robot-excited-outline" size={48} color="#7c4dff" />
                </LinearGradient>
                <Text style={styles.emptyTitle}>Merhaba! 👋</Text>
                <Text style={styles.emptyDesc}>
                  Ders çalışırken aklına takılan her şeyi sorabilirsin.{'\n'}Konu anlatımı, tanımlar, formüller...
                </Text>
                {/* Quick Prompts */}
                <View style={styles.quickGrid}>
                  {QUICK_PROMPTS.map(prompt => (
                    <TouchableOpacity
                      key={prompt}
                      style={styles.quickCard}
                      onPress={() => sendMessage(prompt.replace(/^[^\s]+\s/, ''))}
                    >
                      <Text style={styles.quickText}>{prompt}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            }
          />
        )}

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="Bir konu veya soru sor..."
              placeholderTextColor="#666"
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={500}
              returnKeyType="send"
              onSubmitEditing={() => sendMessage()}
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
              onPress={() => sendMessage()}
              disabled={!input.trim() || loading}
            >
              <LinearGradient
                colors={input.trim() && !loading ? ['#7c4dff', '#5635b5'] : ['#2a2a2a', '#2a2a2a']}
                style={styles.sendGradient}
              >
                {loading
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <MaterialIcons name="arrow-upward" size={20} color="#fff" />
                }
              </LinearGradient>
            </TouchableOpacity>
          </View>
          <Text style={styles.disclaimer}>EduAI hata yapabilir. Önemli bilgileri doğrulayın.</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0e0e0e' },
  flex: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  onlineBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10b981' },
  onlineText: { color: '#10b981', fontSize: 11, fontWeight: '600' },
  headerBadge: {
    backgroundColor: 'rgba(124,77,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(124,77,255,0.4)',
  },
  headerBadgeText: { color: '#cdbdff', fontSize: 11, fontWeight: 'bold', letterSpacing: 1 },

  // Chat
  chatContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
  chatContentEmpty: { flex: 1 },
  centerLoader: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Empty State
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 40 },
  emptyIcon: { width: 90, height: 90, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  emptyTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 8 },
  emptyDesc: { color: '#888', fontSize: 14, textAlign: 'center', lineHeight: 22, paddingHorizontal: 20, marginBottom: 28 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', paddingHorizontal: 10 },
  quickCard: {
    backgroundColor: '#1c1b2e',
    borderWidth: 1,
    borderColor: 'rgba(124,77,255,0.3)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  quickText: { color: '#cdbdff', fontSize: 13, fontWeight: '600' },

  // Messages
  userRow: { alignItems: 'flex-end', marginBottom: 12 },
  userBubble: { maxWidth: '80%', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20, borderBottomRightRadius: 4 },
  userText: { color: '#fff', fontSize: 15, lineHeight: 22 },
  timeText: { color: '#555', fontSize: 10, marginTop: 4, marginRight: 4 },

  aiRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, gap: 10 },
  aiBotIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(124,77,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(124,77,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  aiBubbleWrapper: { flex: 1 },
  aiBubble: {
    backgroundColor: '#1c1b1b',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderTopLeftRadius: 4,
    maxWidth: '100%',
  },
  aiText: { color: '#e5e2e1', fontSize: 15, lineHeight: 23 },
  timeTextAI: { color: '#555', fontSize: 10, marginTop: 4, marginLeft: 4 },

  // Loading
  loadingBubble: { paddingVertical: 16 },
  dotRow: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },

  // Input
  inputBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    backgroundColor: '#0e0e0e',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#1c1b1b',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(124,77,255,0.25)',
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  input: {
    flex: 1,
    color: '#e5e2e1',
    fontSize: 15,
    maxHeight: 120,
    paddingTop: 8,
    paddingBottom: 8,
  },
  sendBtn: { marginBottom: 2 },
  sendBtnDisabled: { opacity: 0.5 },
  sendGradient: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  disclaimer: { color: '#444', fontSize: 10, textAlign: 'center', marginTop: 8 },
});

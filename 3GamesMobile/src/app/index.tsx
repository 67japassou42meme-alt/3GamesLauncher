
import React, { useEffect, useRef, useState } from 'react';
import * as ExpoLinking from 'expo-linking';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  Image,
  ActivityIndicator,
  Linking,
  Animated,
  RefreshControl,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

type Tab = 'home' | 'library' | 'news' | 'profile' | 'friends';

type Game = {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  download_url: string | null;
  platform: string | null;
};

type News = {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  category: string | null;
};

type Profile = {
  id: string;
  username: string;
  avatar_url: string | null;
};

type FriendRequest = {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: string;
  created_at: string;
  sender?: Profile;
  receiver?: Profile;
};

type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export default function HomeScreen() {
  const router = useRouter();
  const ADMIN_UID = '6d8b358f-9b96-4cbb-b0a2-c6545e28d290';

  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [games, setGames] = useState<Game[]>([]);
  const [news, setNews] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [user, setUser] = useState<any>(null);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profileName, setProfileName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);

  // Área social
  const [searchUsername, setSearchUsername] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [friends, setFriends] = useState<Profile[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
  const [socialLoading, setSocialLoading] = useState(false);

  // Chat
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [chatFriend, setChatFriend] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);

  const backgroundMotion = useRef(new Animated.Value(0)).current;
  const backgroundPulse = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const messagesChannel = useRef<any>(null);

  // Confirmação de e-mail por deep link
  const processandoLink = useRef(false);
  const codigoProcessado = useRef<string | null>(null);

  useEffect(() => {
    async function processarLink(url: string | null) {
      if (!url || processandoLink.current) return;

      const parsed = ExpoLinking.parse(url);
      const codeValue = parsed.queryParams?.code;
      const code = Array.isArray(codeValue) ? codeValue[0] : codeValue;

      if (typeof code !== 'string' || !code) return;
      if (codigoProcessado.current === code) return;

      processandoLink.current = true;
      codigoProcessado.current = code;

      try {
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (error) throw error;

        Alert.alert(
          'E-mail confirmado!',
          'Sua conta 3Games foi verificada. Você já pode usar o aplicativo.'
        );
      } catch (err: any) {
        codigoProcessado.current = null;

        Alert.alert(
          'Erro na confirmação',
          err.message || 'Não foi possível confirmar sua conta.'
        );
      } finally {
        processandoLink.current = false;
      }
    }

    Linking.getInitialURL().then(processarLink);

    const subscription = Linking.addEventListener('url', ({ url }) => {
      processarLink(url);
    });

    return () => subscription.remove();
  }, []);

  // Animação do papel de parede
  useEffect(() => {
    const movement = Animated.loop(
      Animated.sequence([
        Animated.timing(backgroundMotion, {
          toValue: 1,
          duration: 7000,
          useNativeDriver: true,
        }),
        Animated.timing(backgroundMotion, {
          toValue: 0,
          duration: 7000,
          useNativeDriver: true,
        }),
      ])
    );

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(backgroundPulse, {
          toValue: 1,
          duration: 2200,
          useNativeDriver: true,
        }),
        Animated.timing(backgroundPulse, {
          toValue: 0,
          duration: 2200,
          useNativeDriver: true,
        }),
      ])
    );

    movement.start();
    pulse.start();

    return () => {
      movement.stop();
      pulse.stop();
    };
  }, [backgroundMotion, backgroundPulse]);

  // Transição entre telas
  useEffect(() => {
    Animated.sequence([
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(screenOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeTab, screenOpacity]);

  // Sessão
  useEffect(() => {
    let mounted = true;

    async function carregarSessao() {
      const { data } = await supabase.auth.getSession();

      if (mounted) {
        setUser(data.session?.user ?? null);
        setProfileLoading(false);
      }
    }

    carregarSessao();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Perfil
  useEffect(() => {
    if (user) {
      carregarPerfil();
      carregarSocial();
    } else {
      setProfileName('');
      setAvatarUrl(null);
      setFriends([]);
      setIncomingRequests([]);
      setOutgoingRequests([]);
      fecharChat();
    }
  }, [user]);

  async function carregarPerfil() {
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('username, avatar_url')
      .eq('id', user.id)
      .maybeSingle();

    if (!error && data) {
      setProfileName(data.username || '');
      setAvatarUrl(data.avatar_url || null);
    } else {
      setProfileName(user.user_metadata?.username || '');
    }
  }

  // Autenticação
  async function entrarOuCriarConta() {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Atenção', 'Preencha o e-mail e a senha.');
      return;
    }

    if (authMode === 'signup' && !username.trim()) {
      Alert.alert('Atenção', 'Escolha um nome de usuário.');
      return;
    }

    if (authMode === 'signup' && password.length < 6) {
      Alert.alert('Atenção', 'A senha precisa ter pelo menos 6 caracteres.');
      return;
    }

    setAuthLoading(true);

    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: username.trim() },
            emailRedirectTo: '3gamesmobile://auth/callback',
          },
        });

        if (error) throw error;

        if (!data.session) {
          Alert.alert(
            'Conta criada',
            'Confira seu e-mail para confirmar o cadastro.'
          );
        } else {
          Alert.alert('Sucesso', 'Sua conta 3Games foi criada!');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        Alert.alert('Bem-vindo', 'Login realizado com sucesso!');
      }

      setPassword('');
    } catch (err: any) {
      Alert.alert('Erro', err.message || 'Não foi possível acessar a conta.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function salvarPerfil() {
    if (!user) return;

    if (!profileName.trim()) {
      Alert.alert('Atenção', 'Digite um nome de usuário.');
      return;
    }

    setAuthLoading(true);

    const { error } = await supabase
      .from('profiles')
      .update({ username: profileName.trim() })
      .eq('id', user.id);

    setAuthLoading(false);

    if (error) {
      Alert.alert('Erro', error.message);
      return;
    }

    Alert.alert('Sucesso', 'Perfil atualizado!');
    carregarSocial();
  }

  async function sairDaConta() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      Alert.alert('Erro', error.message);
      return;
    }

    setProfileName('');
    setEmail('');
    setPassword('');
  }

  // Foto de perfil
  async function escolherAvatar() {
    if (!user) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        'Permissão necessária',
        'Permita o acesso à galeria para escolher uma foto.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) return;

    setAuthLoading(true);

    try {
      const asset = result.assets[0];
      const response = await fetch(asset.uri);
      const arrayBuffer = await response.arrayBuffer();

      const extension = asset.mimeType?.includes('png') ? 'png' : 'jpg';
      const contentType = extension === 'png' ? 'image/png' : 'image/jpeg';
      const filePath = `${user.id}/${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, arrayBuffer, {
          contentType,
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      setAvatarUrl(publicUrl);
      Alert.alert('Sucesso', 'Foto de perfil atualizada!');
    } catch (err: any) {
      Alert.alert('Erro ao enviar foto', err.message || 'Tente novamente.');
    } finally {
      setAuthLoading(false);
    }
  }

  // Jogos e notícias
  async function carregarDados() {
    setError('');

    const [gamesResult, newsResult] = await Promise.all([
      supabase
        .from('games')
        .select('*')
        .order('created_at', { ascending: false }),

      supabase
        .from('news')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);

    if (gamesResult.error || newsResult.error) {
      setError(
        gamesResult.error?.message ||
        newsResult.error?.message ||
        'Erro ao carregar dados.'
      );
    } else {
      setGames((gamesResult.data || []) as Game[]);
      setNews((newsResult.data || []) as News[]);
    }
  }

  useEffect(() => {
    async function iniciar() {
      setLoading(true);
      await carregarDados();
      setLoading(false);
    }

    iniciar();
  }, []);

  async function atualizar() {
    setRefreshing(true);
    await carregarDados();

    if (user) await carregarSocial();

    setRefreshing(false);
  }

  function abrirLink(url: string | null) {
    if (!url) return;

    if (!url.startsWith('https://') && !url.startsWith('http://')) {
      return;
    }

    Linking.openURL(url).catch(() => {
      setError('Não foi possível abrir o endereço.');
    });
  }

  // Funções sociais
  async function carregarSocial() {
    if (!user) return;

    setSocialLoading(true);

    try {
      const [friendshipsResult, incomingResult, outgoingResult] =
        await Promise.all([
          supabase
            .from('friendships')
            .select('user1_id, user2_id')
            .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`),

          supabase
            .from('friend_requests')
            .select('*')
            .eq('receiver_id', user.id)
            .eq('status', 'pending')
            .order('created_at', { ascending: false }),

          supabase
            .from('friend_requests')
            .select('*')
            .eq('sender_id', user.id)
            .eq('status', 'pending')
            .order('created_at', { ascending: false }),
        ]);

      if (friendshipsResult.error) throw friendshipsResult.error;
      if (incomingResult.error) throw incomingResult.error;
      if (outgoingResult.error) throw outgoingResult.error;

      const friendshipRows = friendshipsResult.data || [];
      const friendIds = friendshipRows.map((item: any) =>
        item.user1_id === user.id ? item.user2_id : item.user1_id
      );

      let friendProfiles: Profile[] = [];

      if (friendIds.length > 0) {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, username, avatar_url')
          .in('id', friendIds);

        if (error) throw error;
        friendProfiles = (data || []) as Profile[];
      }

      const incomingRows = incomingResult.data || [];
      const outgoingRows = outgoingResult.data || [];

      const incomingIds = incomingRows.map((item: any) => item.sender_id);
      const outgoingIds = outgoingRows.map((item: any) => item.receiver_id);
      const requestIds = [...new Set([...incomingIds, ...outgoingIds])];

      let requestProfiles: Profile[] = [];

      if (requestIds.length > 0) {
        const { data } = await supabase
          .from('profiles')
          .select('id, username, avatar_url')
          .in('id', requestIds);

        requestProfiles = (data || []) as Profile[];
      }

      setFriends(friendProfiles);

      setIncomingRequests(
        incomingRows.map((request: any) => ({
          ...request,
          sender: requestProfiles.find((p) => p.id === request.sender_id),
        }))
      );

      setOutgoingRequests(
        outgoingRows.map((request: any) => ({
          ...request,
          receiver: requestProfiles.find((p) => p.id === request.receiver_id),
        }))
      );
    } catch (err: any) {
      console.log('Erro ao carregar área social:', err.message);
    } finally {
      setSocialLoading(false);
    }
  }

  async function pesquisarUsuarios() {
    if (!user) {
      Alert.alert('Atenção', 'Entre na sua conta primeiro.');
      return;
    }

    if (searchUsername.trim().length < 2) {
      Alert.alert('Atenção', 'Digite pelo menos 2 letras.');
      return;
    }

    setSearchLoading(true);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .ilike('username', `%${searchUsername.trim()}%`)
        .neq('id', user.id)
        .limit(15);

      if (error) throw error;

      setSearchResults((data || []) as Profile[]);
    } catch (err: any) {
      Alert.alert('Erro na pesquisa', err.message);
    } finally {
      setSearchLoading(false);
    }
  }

  async function enviarSolicitacao(friendId: string) {
    if (!user) return;

    try {
      const jaAmigo = friends.some((friend) => friend.id === friendId);

      if (jaAmigo) {
        Alert.alert('Aviso', 'Essa pessoa já está na sua lista de amigos.');
        return;
      }

      const { data: existing } = await supabase
        .from('friend_requests')
        .select('id, status')
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`
        )
        .eq('status', 'pending')
        .maybeSingle();

      if (existing) {
        Alert.alert('Aviso', 'Já existe uma solicitação pendente.');
        return;
      }

      const { error } = await supabase
        .from('friend_requests')
        .insert({
          sender_id: user.id,
          receiver_id: friendId,
          status: 'pending',
        });

      if (error) throw error;

      Alert.alert('Enviado', 'Solicitação de amizade enviada!');
      carregarSocial();
    } catch (err: any) {
      Alert.alert('Erro', err.message);
    }
  }

  async function responderSolicitacao(
    requestId: string,
    aceitar: boolean
  ) {
    try {
      const { error } = await supabase
        .from('friend_requests')
        .update({ status: aceitar ? 'accepted' : 'rejected' })
        .eq('id', requestId);

      if (error) throw error;

      Alert.alert(
        aceitar ? 'Amizade aceita' : 'Solicitação recusada',
        aceitar
          ? 'Agora vocês são amigos!'
          : 'A solicitação foi recusada.'
      );

      await carregarSocial();
    } catch (err: any) {
      Alert.alert('Erro', err.message);
    }
  }

  // Chat
  function fecharChat() {
    setConversationId(null);
    setChatFriend(null);
    setMessages([]);
    setMessageText('');

    if (messagesChannel.current) {
      supabase.removeChannel(messagesChannel.current);
      messagesChannel.current = null;
    }
  }

  async function abrirChat(friend: Profile) {
    if (!user) return;

    setChatLoading(true);
    setChatFriend(friend);

    try {
      const { data, error } = await supabase.rpc(
        'create_private_conversation',
        { friend_uuid: friend.id }
      );

      if (error) throw error;

      const id = data as string;

      setConversationId(id);

      const { data: messageData, error: messageError } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', id)
        .order('created_at', { ascending: true });

      if (messageError) throw messageError;

      setMessages((messageData || []) as Message[]);

      if (messagesChannel.current) {
        supabase.removeChannel(messagesChannel.current);
      }

      const channel = supabase
        .channel(`mobile-chat-${id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${id}`,
          },
          (payload) => {
            const newMessage = payload.new as Message;

            setMessages((current) => {
              if (current.some((item) => item.id === newMessage.id)) {
                return current;
              }

              return [...current, newMessage];
            });
          }
        )
        .subscribe();

      messagesChannel.current = channel;
    } catch (err: any) {
      Alert.alert('Erro ao abrir conversa', err.message);
      setChatFriend(null);
    } finally {
      setChatLoading(false);
    }
  }

  async function enviarMensagem() {
    if (!user || !conversationId || !messageText.trim()) return;

    const content = messageText.trim();
    setMessageText('');
    setSendingMessage(true);

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: user.id,
          content,
        });

      if (error) throw error;
    } catch (err: any) {
      setMessageText(content);
      Alert.alert('Erro ao enviar mensagem', err.message);
    } finally {
      setSendingMessage(false);
    }
  }

  // Componentes visuais
  function AnimatedWallpaper() {
    const translateX = backgroundMotion.interpolate({
      inputRange: [0, 1],
      outputRange: [-90, 110],
    });

    const translateY = backgroundMotion.interpolate({
      inputRange: [0, 1],
      outputRange: [70, -70],
    });

    const glowOpacity = backgroundPulse.interpolate({
      inputRange: [0, 1],
      outputRange: [0.18, 0.48],
    });

    const glowScale = backgroundPulse.interpolate({
      inputRange: [0, 1],
      outputRange: [0.85, 1.18],
    });

    return (
      <View pointerEvents="none" style={styles.wallpaper}>
        <View style={styles.wallpaperBase} />

        <Animated.View
          style={[
            styles.wallpaperGlow,
            styles.glowOne,
            {
              opacity: glowOpacity,
              transform: [{ translateX }, { translateY }, { scale: glowScale }],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.wallpaperGlow,
            styles.glowTwo,
            {
              opacity: glowOpacity,
              transform: [
                { translateX: Animated.multiply(translateX, -1) },
                { translateY: Animated.multiply(translateY, -1) },
                { scale: glowScale },
              ],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.wallpaperGlow,
            styles.glowThree,
            {
              opacity: Animated.multiply(glowOpacity, 0.8),
              transform: [{ translateY }, { translateX }, { scale: glowScale }],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.glowRing,
            styles.ringOne,
            { opacity: glowOpacity, transform: [{ translateX }, { scale: glowScale }] },
          ]}
        />

        <Animated.View
          style={[
            styles.glowRing,
            styles.ringTwo,
            { opacity: glowOpacity, transform: [{ translateY }, { scale: glowScale }] },
          ]}
        />

        <View style={styles.wallpaperLine} />
        <View style={styles.wallpaperLineTwo} />
      </View>
    );
  }

  function renderAvatar(profile: Profile | null, size = 45) {
    if (profile?.avatar_url) {
      return (
        <Image
          source={{ uri: profile.avatar_url }}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: '#222',
          }}
        />
      );
    }

    return (
      <View
        style={[
          styles.smallAvatar,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        <Text style={styles.avatarText}>
          {(profile?.username || '3G').charAt(0).toUpperCase()}
        </Text>
      </View>
    );
  }

  function renderGameCard(game: Game) {
    return (
      <View key={game.id} style={styles.gameCard}>
        {game.image_url ? (
          <Image
            source={{ uri: game.image_url }}
            style={styles.gameImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderText}>3GAMES</Text>
          </View>
        )}

        <View style={styles.cardContent}>
          <Text style={styles.gameTitle}>{game.title}</Text>
          <Text style={styles.cardDescription}>
            {game.description || 'Conheça este jogo na 3Games.'}
          </Text>

          {!!game.platform && (
            <Text style={styles.platform}>{game.platform}</Text>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => abrirLink(game.download_url)}
          >
            <Text style={styles.buttonText}>
              {game.download_url ? 'ACESSAR JOGO →' : 'INDISPONÍVEL'}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  function renderNewsCard(item: News) {
    return (
      <View key={item.id} style={styles.newsCard}>
        {item.image_url && (
          <Image
            source={{ uri: item.image_url }}
            style={styles.newsImage}
            resizeMode="cover"
          />
        )}

        <View style={styles.cardContent}>
          {!!item.category && (
            <Text style={styles.newsCategory}>{item.category}</Text>
          )}

          <Text style={styles.newsTitle}>{item.title}</Text>
          <Text style={styles.cardDescription}>{item.content}</Text>
        </View>
      </View>
    );
  }

  // Início
  function renderHome() {
    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={atualizar}
            tintColor="#E32636"
          />
        }
      >
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>3GAMES STUDIOS</Text>
          <Text style={styles.description}>
            Jogos, novidades e experiências em um só lugar.
          </Text>

          <Pressable
            style={styles.button}
            onPress={() => setActiveTab('library')}
          >
            <Text style={styles.buttonText}>EXPLORAR BIBLIOTECA →</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>DESTAQUES</Text>

          <View style={styles.featureCard}>
            <Text style={styles.featureTag}>3GAMES</Text>
            <Text style={styles.featureTitle}>UM NOVO JEITO DE JOGAR.</Text>
            <Text style={styles.cardDescription}>
              Sua central de jogos e novidades em um só lugar.
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.sectionTitle}>JOGOS</Text>
            <Pressable onPress={() => setActiveTab('library')}>
              <Text style={styles.seeMore}>VER TODOS →</Text>
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator color="#E32636" style={styles.loader} />
          ) : games.length > 0 ? (
            games.slice(0, 3).map(renderGameCard)
          ) : (
            <EmptyCard text="Os jogos adicionados aparecerão aqui." />
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.sectionTitle}>ÚLTIMAS NOTÍCIAS</Text>
            <Pressable onPress={() => setActiveTab('news')}>
              <Text style={styles.seeMore}>VER TODAS →</Text>
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator color="#E32636" style={styles.loader} />
          ) : news.length > 0 ? (
            news.slice(0, 3).map(renderNewsCard)
          ) : (
            <EmptyCard text="As novidades da 3Games aparecerão aqui." />
          )}
        </View>

        {!!error && <ErrorMessage message={error} onRetry={atualizar} />}
      </ScrollView>
    );
  }

  // Biblioteca
  function renderLibrary() {
    return (
      <ScrollView
        contentContainerStyle={styles.pageContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={atualizar} tintColor="#E32636" />
        }
      >
        <Text style={styles.pageTitle}>BIBLIOTECA</Text>
        <Text style={styles.pageSubtitle}>EXPLORE OS JOGOS DA 3GAMES</Text>

        {loading ? (
          <ActivityIndicator color="#E32636" style={styles.loader} />
        ) : games.length > 0 ? (
          games.map(renderGameCard)
        ) : (
          <EmptyCard text="Nenhum jogo disponível no momento." />
        )}

        {!!error && <ErrorMessage message={error} onRetry={atualizar} />}
      </ScrollView>
    );
  }

  // Notícias
  function renderNews() {
    return (
      <ScrollView
        contentContainerStyle={styles.pageContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={atualizar} tintColor="#E32636" />
        }
      >
        <Text style={styles.pageTitle}>NOTÍCIAS</Text>
        <Text style={styles.pageSubtitle}>FIQUE POR DENTRO DAS NOVIDADES</Text>

        {loading ? (
          <ActivityIndicator color="#E32636" style={styles.loader} />
        ) : news.length > 0 ? (
          news.map(renderNewsCard)
        ) : (
          <EmptyCard text="Nenhuma notícia publicada ainda." />
        )}

        {!!error && <ErrorMessage message={error} onRetry={atualizar} />}
      </ScrollView>
    );
  }

  // Perfil
  function renderProfile() {
    if (profileLoading) {
      return (
        <View style={styles.emptyScreen}>
          <ActivityIndicator color="#E32636" size="large" />
        </View>
      );
    }

    if (!user) {
      return (
        <ScrollView contentContainerStyle={styles.profileContent}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>3G</Text>
          </View>

          <Text style={styles.pageTitle}>SUA CONTA 3GAMES</Text>
          <Text style={styles.cardDescription}>
            Entre ou crie sua conta para acessar seu perfil.
          </Text>

          <View style={styles.authSwitch}>
            <Pressable
              onPress={() => setAuthMode('login')}
              style={[styles.authOption, authMode === 'login' && styles.authOptionActive]}
            >
              <Text style={styles.authOptionText}>ENTRAR</Text>
            </Pressable>

            <Pressable
              onPress={() => setAuthMode('signup')}
              style={[styles.authOption, authMode === 'signup' && styles.authOptionActive]}
            >
              <Text style={styles.authOptionText}>CRIAR CONTA</Text>
            </Pressable>
          </View>

          {authMode === 'signup' && (
            <TextInput
              style={styles.authInput}
              placeholder="Nome de usuário"
              placeholderTextColor="#777"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
          )}

          <TextInput
            style={styles.authInput}
            placeholder="E-mail"
            placeholderTextColor="#777"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <TextInput
            style={styles.authInput}
            placeholder="Senha"
            placeholderTextColor="#777"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Pressable
            style={styles.authButton}
            onPress={entrarOuCriarConta}
            disabled={authLoading}
          >
            {authLoading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.buttonText}>
                {authMode === 'login' ? 'ENTRAR NA CONTA' : 'CRIAR MINHA CONTA'}
              </Text>
            )}
          </Pressable>
        </ScrollView>
      );
    }

    const currentProfile: Profile = {
      id: user.id,
      username: profileName || user.email || '3G',
      avatar_url: avatarUrl,
    };

    return (
      <ScrollView contentContainerStyle={styles.profileContent}>
        {renderAvatar(currentProfile, 85)}

        <Pressable style={styles.secondaryButton} onPress={escolherAvatar}>
          <Text style={styles.secondaryButtonText}>ALTERAR FOTO DE PERFIL</Text>
        </Pressable>

        <Text style={styles.pageTitle}>MEU PERFIL</Text>
        <Text style={styles.cardDescription}>{user.email}</Text>

        <Text style={styles.inputLabel}>NOME DE USUÁRIO</Text>
        <TextInput
          style={styles.authInput}
          placeholder="Seu nome"
          placeholderTextColor="#777"
          value={profileName}
          onChangeText={setProfileName}
        />

        <Pressable
          style={styles.authButton}
          onPress={salvarPerfil}
          disabled={authLoading}
        >
          {authLoading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.buttonText}>SALVAR PERFIL</Text>
          )}
        </Pressable>

        {user.id === ADMIN_UID && (
          <Pressable
            style={[styles.authButton, styles.adminButton]}
            onPress={() => router.push('/admin')}
          >
            <Text style={styles.buttonText}>PAINEL ADMINISTRATIVO →</Text>
          </Pressable>
        )}

        <Pressable style={styles.logoutButton} onPress={sairDaConta}>
          <Text style={styles.logoutText}>SAIR DA CONTA</Text>
        </Pressable>
      </ScrollView>
    );
  }

  // Área de amigos e mensagens
  function renderFriends() {
    if (!user) {
      return (
        <View style={styles.emptyScreen}>
          <Text style={styles.pageTitle}>ÁREA SOCIAL</Text>
          <Text style={styles.cardDescription}>
            Entre na sua conta para adicionar amigos e conversar.
          </Text>
          <Pressable
            style={styles.authButton}
            onPress={() => setActiveTab('profile')}
          >
            <Text style={styles.buttonText}>IR PARA LOGIN</Text>
          </Pressable>
        </View>
      );
    }

    if (chatFriend && conversationId) {
      return (
        <KeyboardAvoidingView
          style={styles.chatScreen}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
          <View style={styles.chatHeader}>
            <Pressable onPress={fecharChat} style={styles.backButton}>
              <Text style={styles.backButtonText}>‹</Text>
            </Pressable>

            {renderAvatar(chatFriend, 40)}

            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.friendName}>{chatFriend.username}</Text>
              <Text style={styles.onlineText}>Conversa privada</Text>
            </View>
          </View>

          {chatLoading ? (
            <ActivityIndicator color="#E32636" style={styles.loader} />
          ) : (
            <ScrollView
              style={styles.messagesList}
              contentContainerStyle={{ padding: 15, paddingBottom: 25 }}
            >
              {messages.length === 0 ? (
                <Text style={styles.emptyChatText}>
                  Esta conversa está vazia. Envie a primeira mensagem!
                </Text>
              ) : (
                messages.map((message) => {
                  const mine = message.sender_id === user.id;

                  return (
                    <View
                      key={message.id}
                      style={[
                        styles.messageBubble,
                        mine ? styles.myMessage : styles.theirMessage,
                      ]}
                    >
                      <Text style={styles.messageText}>{message.content}</Text>
                      <Text style={styles.messageTime}>
                        {new Date(message.created_at).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                  );
                })
              )}
            </ScrollView>
          )}

          <View style={styles.messageInputArea}>
            <TextInput
              style={styles.messageInput}
              placeholder="Escreva uma mensagem..."
              placeholderTextColor="#777"
              value={messageText}
              onChangeText={setMessageText}
              multiline
            />

            <Pressable
              style={styles.sendButton}
              onPress={enviarMensagem}
              disabled={sendingMessage || !messageText.trim()}
            >
              {sendingMessage ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.sendButtonText}>➤</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      );
    }

    return (
      <ScrollView
        contentContainerStyle={styles.pageContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={atualizar}
            tintColor="#E32636"
          />
        }
      >
        <Text style={styles.pageTitle}>ÁREA SOCIAL</Text>
        <Text style={styles.pageSubtitle}>AMIGOS E CONVERSAS 3GAMES</Text>

        <View style={styles.socialSearch}>
          <TextInput
            style={styles.searchInput}
            placeholder="Pesquisar nome de usuário..."
            placeholderTextColor="#777"
            value={searchUsername}
            onChangeText={setSearchUsername}
            autoCapitalize="none"
            onSubmitEditing={pesquisarUsuarios}
          />

          <Pressable style={styles.searchButton} onPress={pesquisarUsuarios}>
            {searchLoading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.buttonText}>BUSCAR</Text>
            )}
          </Pressable>
        </View>

        {searchResults.length > 0 && (
          <View style={styles.socialSection}>
            <Text style={styles.sectionTitle}>RESULTADOS</Text>

            {searchResults.map((profile) => (
              <View key={profile.id} style={styles.friendCard}>
                {renderAvatar(profile)}

                <View style={styles.friendInfo}>
                  <Text style={styles.friendName}>{profile.username}</Text>
                  <Text style={styles.onlineText}>Usuário 3Games</Text>
                </View>

                <Pressable
                  style={styles.miniButton}
                  onPress={() => enviarSolicitacao(profile.id)}
                >
                  <Text style={styles.miniButtonText}>ADICIONAR</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={styles.socialSection}>
          <View style={styles.row}>
            <Text style={styles.sectionTitle}>SOLICITAÇÕES RECEBIDAS</Text>
            <Text style={styles.requestCount}>{incomingRequests.length}</Text>
          </View>

          {incomingRequests.length === 0 ? (
            <EmptyCard text="Você não tem solicitações pendentes." />
          ) : (
            incomingRequests.map((request) => (
              <View key={request.id} style={styles.friendCard}>
                {renderAvatar(request.sender || null)}

                <View style={styles.friendInfo}>
                  <Text style={styles.friendName}>
                    {request.sender?.username || 'Usuário'}
                  </Text>
                  <Text style={styles.onlineText}>Quer ser seu amigo</Text>
                </View>

                <View style={styles.requestActions}>
                  <Pressable
                    style={styles.acceptButton}
                    onPress={() => responderSolicitacao(request.id, true)}
                  >
                    <Text style={styles.miniButtonText}>✓</Text>
                  </Pressable>

                  <Pressable
                    style={styles.rejectButton}
                    onPress={() => responderSolicitacao(request.id, false)}
                  >
                    <Text style={styles.miniButtonText}>✕</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.socialSection}>
          <Text style={styles.sectionTitle}>SOLICITAÇÕES ENVIADAS</Text>

          {outgoingRequests.length === 0 ? (
            <EmptyCard text="Você não enviou solicitações pendentes." />
          ) : (
            outgoingRequests.map((request) => (
              <View key={request.id} style={styles.friendCard}>
                {renderAvatar(request.receiver || null)}
                <View style={styles.friendInfo}>
                  <Text style={styles.friendName}>
                    {request.receiver?.username || 'Usuário'}
                  </Text>
                  <Text style={styles.onlineText}>Aguardando resposta</Text>
                </View>
                <Text style={styles.pendingText}>PENDENTE</Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.socialSection}>
          <View style={styles.row}>
            <Text style={styles.sectionTitle}>MEUS AMIGOS</Text>
            <Text style={styles.requestCount}>{friends.length}</Text>
          </View>

          {socialLoading ? (
            <ActivityIndicator color="#E32636" style={styles.loader} />
          ) : friends.length === 0 ? (
            <EmptyCard text="Adicione pessoas para conversar com elas." />
          ) : (
            friends.map((friend) => (
              <Pressable
                key={friend.id}
                style={styles.friendCard}
                onPress={() => abrirChat(friend)}
              >
                {renderAvatar(friend)}

                <View style={styles.friendInfo}>
                  <Text style={styles.friendName}>{friend.username}</Text>
                  <Text style={styles.onlineText}>Toque para conversar</Text>
                </View>

                <Text style={styles.chatArrow}>›</Text>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    );
  }

  function renderContent() {
    switch (activeTab) {
      case 'library':
        return renderLibrary();
      case 'news':
        return renderNews();
      case 'profile':
        return renderProfile();
      case 'friends':
        return renderFriends();
      default:
        return renderHome();
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <AnimatedWallpaper />

      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>
            3GAMES<Text style={styles.red}>.</Text>
          </Text>
          <Text style={styles.subtitle}>GAMES STUDIOS</Text>
        </View>

        <Pressable
          style={styles.profileButton}
          onPress={() => setActiveTab('profile')}
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.headerAvatar} />
          ) : (
            <Text style={styles.profileButtonText}>
              {user
                ? (profileName || user.email || '3G').charAt(0).toUpperCase()
                : '3G'}
            </Text>
          )}
        </Pressable>
      </View>

      <Animated.View style={[styles.content, { opacity: screenOpacity }]}>
        {renderContent()}
      </Animated.View>

      <View style={styles.bottomBar}>
        <TabButton
          label="INÍCIO"
          symbol="⌂"
          active={activeTab === 'home'}
          onPress={() => {
            fecharChat();
            setActiveTab('home');
          }}
        />

        <TabButton
          label="JOGOS"
          symbol="▣"
          active={activeTab === 'library'}
          onPress={() => {
            fecharChat();
            setActiveTab('library');
          }}
        />

        <TabButton
          label="NOTÍCIAS"
          symbol="▤"
          active={activeTab === 'news'}
          onPress={() => {
            fecharChat();
            setActiveTab('news');
          }}
        />

        <TabButton
          label="AMIGOS"
          symbol="♧"
          active={activeTab === 'friends'}
          onPress={() => {
            fecharChat();
            setActiveTab('friends');
            if (user) carregarSocial();
          }}
        />

        <TabButton
          label="PERFIL"
          symbol="◉"
          active={activeTab === 'profile'}
          onPress={() => {
            fecharChat();
            setActiveTab('profile');
          }}
        />
      </View>
    </SafeAreaView>
  );
}

// Componentes auxiliares
function EmptyCard({ text }: { text: string }) {
  return (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyTitle}>SEM CONTEÚDO</Text>
      <Text style={styles.cardDescription}>{text}</Text>
    </View>
  );
}

function ErrorMessage({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.errorCard}>
      <Text style={styles.errorText}>{message}</Text>
      <Pressable onPress={onRetry}>
        <Text style={styles.seeMore}>TENTAR NOVAMENTE</Text>
      </Pressable>
    </View>
  );
}

function TabButton({
  label,
  symbol,
  active,
  onPress,
}: {
  label: string;
  symbol: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.tabButton,
        pressed && styles.tabPressed,
      ]}
      onPress={onPress}
    >
      <Text style={[styles.tabSymbol, active && styles.activeTab]}>
        {symbol}
      </Text>
      <Text style={[styles.tabLabel, active && styles.activeTab]}>
        {label}
      </Text>
      {active && <View style={styles.activeIndicator} />}
    </Pressable>
  );
}

// Estilos
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090909' },
  wallpaper: { ...StyleSheet.absoluteFill, overflow: 'hidden', zIndex: 0 },
  wallpaperBase: { ...StyleSheet.absoluteFill, backgroundColor: '#090909' },
  wallpaperGlow: {
    position: 'absolute',
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: '#F00035',
  },
  glowOne: { top: 35, right: -115 },
  glowTwo: {
    bottom: 75,
    left: -145,
    width: 370,
    height: 370,
    borderRadius: 185,
    backgroundColor: '#B00028',
  },
  glowThree: {
    top: '42%',
    right: -165,
    width: 270,
    height: 270,
    borderRadius: 135,
    backgroundColor: '#FF173D',
  },
  glowRing: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 2,
    borderColor: 'rgba(255,35,65,0.32)',
  },
  ringOne: { top: '18%', left: -150 },
  ringTwo: {
    bottom: '12%',
    right: -145,
    width: 290,
    height: 290,
    borderRadius: 145,
  },
  wallpaperLine: {
    position: 'absolute',
    top: '35%',
    left: -100,
    width: 400,
    height: 1,
    backgroundColor: 'rgba(255,30,50,0.15)',
    transform: [{ rotate: '-25deg' }],
  },
  wallpaperLineTwo: {
    position: 'absolute',
    top: '70%',
    right: -100,
    width: 400,
    height: 1,
    backgroundColor: 'rgba(255,30,50,0.15)',
    transform: [{ rotate: '-25deg' }],
  },
  header: {
    height: 75,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#242424',
    backgroundColor: 'rgba(9,9,9,0.65)',
    zIndex: 1,
  },
  logo: { color: '#FFF', fontSize: 25, fontWeight: '900', letterSpacing: 1 },
  red: { color: '#E32636' },
  subtitle: { color: '#777', fontSize: 9, letterSpacing: 3, marginTop: 3 },
  profileButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#1C1C1C',
    borderWidth: 1,
    borderColor: '#E32636',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  profileButtonText: { color: '#FFF', fontWeight: '900' },
  headerAvatar: { width: 42, height: 42, borderRadius: 12 },
  content: { flex: 1, zIndex: 1 },
  scrollContent: { paddingBottom: 25 },
  pageContent: { padding: 20, paddingBottom: 35 },
  hero: {
    margin: 18,
    marginTop: 24,
    padding: 23,
    paddingVertical: 32,
    backgroundColor: 'rgba(35,12,17,0.82)',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#71303A',
    overflow: 'hidden',
  },
  heroLabel: {
    color: '#E32636',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 3,
    marginBottom: 25,
  },
  description: {
    color: '#AAA',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 17,
    marginBottom: 25,
  },
  button: {
    backgroundColor: '#E32636',
    padding: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  buttonPressed: { opacity: 0.7, transform: [{ scale: 0.97 }] },
  buttonText: { color: '#FFF', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  section: { paddingHorizontal: 20, marginTop: 17, marginBottom: 15 },
  sectionTitle: { color: '#FFF', fontSize: 15, fontWeight: '900', letterSpacing: 1 },
  featureCard: {
    backgroundColor: 'rgba(23,23,23,0.85)',
    padding: 19,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#54232A',
    marginTop: 14,
  },
  featureTag: { color: '#E32636', fontWeight: '900', fontSize: 10, letterSpacing: 2 },
  featureTitle: { color: '#FFF', fontSize: 20, fontWeight: '900', marginTop: 13, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seeMore: { color: '#E32636', fontSize: 10, fontWeight: '900' },
  gameCard: {
    backgroundColor: 'rgba(23,23,23,0.92)',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#54232A',
    overflow: 'hidden',
    marginTop: 14,
  },
  gameImage: { width: '100%', height: 170, backgroundColor: '#222' },
  imagePlaceholder: {
    height: 130,
    backgroundColor: '#241417',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: { color: '#E32636', fontSize: 22, fontWeight: '900', letterSpacing: 4 },
  cardContent: { padding: 17 },
  gameTitle: { color: '#FFF', fontSize: 19, fontWeight: '900' },
  cardDescription: { color: '#999', fontSize: 12, lineHeight: 19, marginTop: 9 },
  platform: { color: '#E32636', fontSize: 10, fontWeight: '900', marginTop: 12 },
  newsCard: {
    backgroundColor: 'rgba(23,23,23,0.92)',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#54232A',
    overflow: 'hidden',
    marginTop: 14,
  },
  newsImage: { width: '100%', height: 160, backgroundColor: '#222' },
  newsCategory: { color: '#E32636', fontSize: 10, fontWeight: '900', letterSpacing: 2, marginBottom: 9 },
  newsTitle: { color: '#FFF', fontSize: 18, fontWeight: '900' },
  emptyCard: {
    backgroundColor: 'rgba(23,23,23,0.85)',
    borderRadius: 12,
    padding: 18,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#54232A',
  },
  emptyTitle: { color: '#E32636', fontSize: 12, fontWeight: '900', letterSpacing: 1, textAlign: 'center' },
  loader: { margin: 30 },
  errorCard: { backgroundColor: '#261416', borderWidth: 1, borderColor: '#71303A', padding: 15, borderRadius: 10, margin: 15, gap: 10 },
  errorText: { color: '#FF9AA4', fontSize: 12 },
  pageTitle: { color: '#FFF', fontSize: 27, fontWeight: '900', marginTop: 12 },
  pageSubtitle: { color: '#E32636', fontSize: 10, fontWeight: '900', letterSpacing: 2, marginTop: 7, marginBottom: 20 },
  emptyScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  avatar: {
    width: 75,
    height: 75,
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: '#E32636',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  avatarText: { color: '#FFF', fontSize: 18, fontWeight: '900' },
  smallAvatar: {
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: '#E32636',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bottomBar: {
    height: 68,
    backgroundColor: 'rgba(17,17,17,0.97)',
    borderTopWidth: 1,
    borderTopColor: '#54232A',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    zIndex: 2,
  },
  tabButton: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center', gap: 4 },
  tabPressed: { opacity: 0.65 },
  tabSymbol: { color: '#777', fontSize: 22 },
  tabLabel: { color: '#777', fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
  activeTab: { color: '#E32636' },
  activeIndicator: { width: 20, height: 3, borderRadius: 5, backgroundColor: '#E32636', marginTop: 2 },
  profileContent: { padding: 25, paddingBottom: 40, alignItems: 'center' },
  authSwitch: { flexDirection: 'row', width: '100%', marginTop: 25, marginBottom: 15, backgroundColor: '#191919', borderRadius: 9, padding: 4 },
  authOption: { flex: 1, padding: 13, alignItems: 'center', borderRadius: 7 },
  authOptionActive: { backgroundColor: '#E32636' },
  authOptionText: { color: '#FFF', fontSize: 11, fontWeight: '900' },
  authInput: { width: '100%', backgroundColor: '#191919', borderWidth: 1, borderColor: '#54232A', borderRadius: 9, padding: 15, color: '#FFF', marginTop: 12 },
  authButton: { width: '100%', backgroundColor: '#E32636', padding: 16, borderRadius: 9, alignItems: 'center', marginTop: 17 },
  adminButton: { backgroundColor: '#292929', borderWidth: 1, borderColor: '#E32636' },
  logoutButton: { width: '100%', padding: 15, borderRadius: 9, borderWidth: 1, borderColor: '#71303A', alignItems: 'center', marginTop: 15 },
  logoutText: { color: '#FF6B78', fontSize: 11, fontWeight: '900' },
  inputLabel: { color: '#E32636', fontSize: 10, fontWeight: '900', alignSelf: 'flex-start', marginTop: 25 },
  secondaryButton: { padding: 12, borderWidth: 1, borderColor: '#71303A', borderRadius: 8, marginTop: 12 },
  secondaryButtonText: { color: '#FF8792', fontSize: 10, fontWeight: '900' },

  // Social
  socialSearch: { flexDirection: 'row', gap: 8, marginTop: 10, alignItems: 'center' },
  searchInput: { flex: 1, backgroundColor: '#191919', borderWidth: 1, borderColor: '#54232A', borderRadius: 9, padding: 13, color: '#FFF' },
  searchButton: { backgroundColor: '#E32636', padding: 14, borderRadius: 9 },
  socialSection: { marginTop: 25 },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(23,23,23,0.93)',
    borderWidth: 1,
    borderColor: '#54232A',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    gap: 11,
  },
  friendInfo: { flex: 1 },
  friendName: { color: '#FFF', fontSize: 13, fontWeight: '900' },
  onlineText: { color: '#888', fontSize: 10, marginTop: 4 },
  miniButton: { backgroundColor: '#E32636', paddingVertical: 10, paddingHorizontal: 11, borderRadius: 7 },
  miniButtonText: { color: '#FFF', fontSize: 9, fontWeight: '900' },
  requestActions: { flexDirection: 'row', gap: 7 },
  acceptButton: { backgroundColor: '#23864A', padding: 11, borderRadius: 7, minWidth: 35, alignItems: 'center' },
  rejectButton: { backgroundColor: '#A52A36', padding: 11, borderRadius: 7, minWidth: 35, alignItems: 'center' },
  pendingText: { color: '#E7A84A', fontSize: 9, fontWeight: '900' },
  requestCount: { color: '#E32636', fontWeight: '900' },
  chatArrow: { color: '#E32636', fontSize: 28, paddingHorizontal: 7 },

  // Chat
  chatScreen: { flex: 1 },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#54232A',
    backgroundColor: 'rgba(20,20,20,0.9)',
  },
  backButton: { paddingHorizontal: 10, paddingVertical: 3, marginRight: 8 },
  backButtonText: { color: '#E32636', fontSize: 35 },
  messagesList: { flex: 1 },
  emptyChatText: { color: '#999', textAlign: 'center', marginTop: 35, fontSize: 12 },
  messageBubble: { maxWidth: '82%', padding: 12, borderRadius: 12, marginBottom: 10 },
  myMessage: { alignSelf: 'flex-end', backgroundColor: '#8F1F2B', borderBottomRightRadius: 3 },
  theirMessage: { alignSelf: 'flex-start', backgroundColor: '#252525', borderBottomLeftRadius: 3 },
  messageText: { color: '#FFF', fontSize: 13, lineHeight: 19 },
  messageTime: { color: '#DDD', fontSize: 9, textAlign: 'right', marginTop: 5 },
  messageInputArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#54232A',
    backgroundColor: '#111',
    gap: 8,
  },
  messageInput: {
    flex: 1,
    maxHeight: 100,
    backgroundColor: '#222',
    borderWidth: 1,
    borderColor: '#54232A',
    borderRadius: 10,
    padding: 12,
    color: '#FFF',
  },
  sendButton: { backgroundColor: '#E32636', borderRadius: 10, padding: 14, minWidth: 48, alignItems: 'center' },
  sendButtonText: { color: '#FFF', fontSize: 17, fontWeight: '900' },
});
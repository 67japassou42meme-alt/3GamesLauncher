
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { supabase } from '../../lib/supabase';

const ADMIN_UID = '6d8b358f-9b96-4cbb-b0a2-c6545e28d290';

type Section = 'dashboard' | 'games' | 'news';

export default function AdminScreen() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [section, setSection] = useState<Section>('dashboard');

  const [games, setGames] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState('Verificando...');

  // Formulário de jogos
  const [gameTitle, setGameTitle] = useState('');
  const [gameDescription, setGameDescription] = useState('');
  const [gameImage, setGameImage] = useState('');
  const [gameDownload, setGameDownload] = useState('');
  const [gamePlatform, setGamePlatform] = useState('PC');

  // Formulário de notícias
  const [newsTitle, setNewsTitle] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsImage, setNewsImage] = useState('');
  const [newsCategory, setNewsCategory] = useState('Novidades');
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);

  useEffect(() => {
    verificarAdmin();
  }, []);

  async function verificarAdmin() {
    const { data, error } = await supabase.auth.getUser();

    if (!error && data.user?.id === ADMIN_UID) {
      setAuthorized(true);
      await carregarDados();
    }

    setLoading(false);
  }

  async function carregarDados() {
    const [gamesResult, newsResult, profilesResult] = await Promise.all([
      supabase
        .from('games')
        .select('*')
        .order('created_at', { ascending: false }),

      supabase
        .from('news')
        .select('*')
        .order('created_at', { ascending: false }),

      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true }),
    ]);

    if (gamesResult.error) {
      console.log('Erro nos jogos:', gamesResult.error.message);
    } else {
      setGames(gamesResult.data || []);
    }

    if (newsResult.error) {
      console.log('Erro nas notícias:', newsResult.error.message);
    } else {
      setNews(newsResult.data || []);
    }

    if (profilesResult.error) {
      console.log('Erro nos perfis:', profilesResult.error.message);
      setConnectionStatus('Verifique as permissões');
    } else {
      setTotalUsers(profilesResult.count ?? 0);
    }

    if (
      !gamesResult.error &&
      !newsResult.error &&
      !profilesResult.error
    ) {
      setConnectionStatus('Conectado');
    }
  }

  // JOGOS

  async function adicionarJogo() {
    if (!gameTitle.trim() || !gameDescription.trim()) {
      Alert.alert('Atenção', 'Preencha o nome e a descrição do jogo.');
      return;
    }

    const { error } = await supabase.from('games').insert({
      title: gameTitle.trim(),
      description: gameDescription.trim(),
      image_url: gameImage.trim() || null,
      download_url: gameDownload.trim() || null,
      platform: gamePlatform.trim() || 'PC',
    });

    if (error) {
      Alert.alert('Erro ao adicionar jogo', error.message);
      return;
    }

    Alert.alert('Sucesso', 'Jogo cadastrado!');

    setGameTitle('');
    setGameDescription('');
    setGameImage('');
    setGameDownload('');
    setGamePlatform('PC');

    await carregarDados();
  }

  function excluirJogo(id: string) {
    Alert.alert('Excluir jogo', 'Deseja realmente excluir este jogo?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('games')
            .delete()
            .eq('id', id);

          if (error) {
            Alert.alert('Erro', error.message);
            return;
          }

          await carregarDados();
        },
      },
    ]);
  }

  // NOTÍCIAS

  function limparFormularioNoticia() {
    setNewsTitle('');
    setNewsContent('');
    setNewsImage('');
    setNewsCategory('Novidades');
    setEditingNewsId(null);
  }

  function prepararEdicao(noticia: any) {
    setNewsTitle(noticia.title || '');
    setNewsContent(noticia.content || '');
    setNewsImage(noticia.image_url || '');
    setNewsCategory(noticia.category || 'Novidades');
    setEditingNewsId(noticia.id);
    setSection('news');
  }

  async function salvarNoticia() {
    if (!newsTitle.trim() || !newsContent.trim()) {
      Alert.alert('Atenção', 'Preencha o título e o conteúdo.');
      return;
    }

    const noticia = {
      title: newsTitle.trim(),
      content: newsContent.trim(),
      image_url: newsImage.trim() || null,
      category: newsCategory.trim() || 'Novidades',
    };

    const result = editingNewsId
      ? await supabase
          .from('news')
          .update(noticia)
          .eq('id', editingNewsId)
      : await supabase.from('news').insert(noticia);

    if (result.error) {
      Alert.alert('Erro ao salvar notícia', result.error.message);
      return;
    }

    Alert.alert(
      'Sucesso',
      editingNewsId ? 'Notícia atualizada!' : 'Notícia publicada!'
    );

    limparFormularioNoticia();
    await carregarDados();
  }

  function excluirNoticia(id: string) {
    Alert.alert('Excluir notícia', 'Deseja realmente excluir esta notícia?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('news')
            .delete()
            .eq('id', id);

          if (error) {
            Alert.alert('Erro', error.message);
            return;
          }

          if (editingNewsId === id) {
            limparFormularioNoticia();
          }

          await carregarDados();
        },
      },
    ]);
  }

  // CARREGAMENTO

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#ff3030" size="large" />
        <Text style={styles.muted}>Carregando painel...</Text>
      </View>
    );
  }

  if (!authorized) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Acesso negado</Text>
        <Text style={styles.muted}>
          Entre com a conta administradora do 3Games.
        </Text>
      </View>
    );
  }

  // INTERFACE

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.brand}>3GAMES STUDIOS</Text>
      <Text style={styles.title}>Painel administrativo</Text>
      <Text style={styles.muted}>
        Central de gerenciamento da plataforma.
      </Text>

      {/* NAVEGAÇÃO */}

      <View style={styles.tabs}>
        {[
          { id: 'dashboard', label: 'Painel' },
          { id: 'games', label: 'Jogos' },
          { id: 'news', label: 'Notícias' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[
              styles.tab,
              section === tab.id && styles.activeTab,
            ]}
            onPress={() => setSection(tab.id as Section)}
          >
            <Text style={styles.tabText}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* DASHBOARD */}

      {section === 'dashboard' && (
        <View>
          <Text style={styles.section}>Visão geral</Text>

          <View style={styles.statsGrid}>
            <View style={styles.dashboardCard}>
              <Text style={styles.dashboardNumber}>{games.length}</Text>
              <Text style={styles.dashboardLabel}>Jogos cadastrados</Text>
            </View>

            <View style={styles.dashboardCard}>
              <Text style={styles.dashboardNumber}>{news.length}</Text>
              <Text style={styles.dashboardLabel}>Notícias publicadas</Text>
            </View>

            <View style={styles.dashboardCard}>
              <Text style={styles.dashboardNumber}>{totalUsers}</Text>
              <Text style={styles.dashboardLabel}>Usuários cadastrados</Text>
            </View>
          </View>

          <View style={styles.connectionCard}>
            <Text style={styles.dashboardLabel}>Conexão com Supabase</Text>
            <Text
              style={[
                styles.connectionText,
                connectionStatus !== 'Conectado' && styles.warningText,
              ]}
            >
              {connectionStatus}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={carregarDados}
          >
            <Text style={styles.buttonText}>ATUALIZAR ESTATÍSTICAS</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* GERENCIAMENTO DE JOGOS */}

      {section === 'games' && (
        <>
          <View style={styles.card}>
            <Text style={styles.section}>Adicionar jogo</Text>

            <TextInput
              style={styles.input}
              placeholder="Nome do jogo"
              placeholderTextColor="#888"
              value={gameTitle}
              onChangeText={setGameTitle}
            />

            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="Descrição"
              placeholderTextColor="#888"
              value={gameDescription}
              onChangeText={setGameDescription}
              multiline
            />

            <TextInput
              style={styles.input}
              placeholder="URL da imagem"
              placeholderTextColor="#888"
              value={gameImage}
              onChangeText={setGameImage}
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="URL de download"
              placeholderTextColor="#888"
              value={gameDownload}
              onChangeText={setGameDownload}
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Plataforma"
              placeholderTextColor="#888"
              value={gamePlatform}
              onChangeText={setGamePlatform}
            />

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={adicionarJogo}
            >
              <Text style={styles.buttonText}>+ ADICIONAR JOGO</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>
              Jogos cadastrados ({games.length})
            </Text>

            {games.map((game) => (
              <View key={game.id} style={styles.item}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemTitle}>{game.title}</Text>
                  <Text style={styles.muted}>
                    {game.platform || 'Sem plataforma'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => excluirJogo(game.id)}
                >
                  <Text style={styles.deleteText}>Excluir</Text>
                </TouchableOpacity>
              </View>
            ))}

            {games.length === 0 && (
              <Text style={styles.muted}>Nenhum jogo cadastrado.</Text>
            )}
          </View>
        </>
      )}

      {/* GERENCIAMENTO DE NOTÍCIAS */}

      {section === 'news' && (
        <>
          <View style={styles.card}>
            <Text style={styles.section}>
              {editingNewsId ? 'Editar notícia' : 'Publicar notícia'}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Título da notícia"
              placeholderTextColor="#888"
              value={newsTitle}
              onChangeText={setNewsTitle}
            />

            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="Conteúdo da notícia"
              placeholderTextColor="#888"
              value={newsContent}
              onChangeText={setNewsContent}
              multiline
            />

            <TextInput
              style={styles.input}
              placeholder="URL da imagem"
              placeholderTextColor="#888"
              value={newsImage}
              onChangeText={setNewsImage}
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Categoria"
              placeholderTextColor="#888"
              value={newsCategory}
              onChangeText={setNewsCategory}
            />

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={salvarNoticia}
            >
              <Text style={styles.buttonText}>
                {editingNewsId ? 'SALVAR ALTERAÇÕES' : '+ PUBLICAR NOTÍCIA'}
              </Text>
            </TouchableOpacity>

            {editingNewsId && (
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={limparFormularioNoticia}
              >
                <Text style={styles.buttonText}>CANCELAR EDIÇÃO</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.section}>
              Notícias publicadas ({news.length})
            </Text>

            {news.map((item) => (
              <View key={item.id} style={styles.newsItem}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.muted}>
                    {item.category || 'Sem categoria'}
                  </Text>
                </View>

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => prepararEdicao(item)}
                  >
                    <Text style={styles.editText}>Editar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => excluirNoticia(item.id)}
                  >
                    <Text style={styles.deleteText}>Excluir</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {news.length === 0 && (
              <Text style={styles.muted}>Nenhuma notícia publicada.</Text>
            )}
          </View>
        </>
      )}

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={carregarDados}
      >
        <Text style={styles.buttonText}>ATUALIZAR DADOS</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// ESTILOS

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08090d',
  },
  content: {
    padding: 22,
    paddingTop: 55,
    paddingBottom: 60,
  },
  center: {
    flex: 1,
    backgroundColor: '#08090d',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  brand: {
    color: '#ff3030',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 4,
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '900',
    marginTop: 10,
  },
  muted: {
    color: '#92929b',
    fontSize: 12,
    marginTop: 5,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 25,
    marginBottom: 10,
  },
  tab: {
    flex: 1,
    padding: 13,
    borderRadius: 10,
    backgroundColor: '#191a22',
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#a91f2b',
  },
  tabText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
  },
  card: {
    backgroundColor: '#15161d',
    borderRadius: 18,
    padding: 18,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#292a33',
  },
  section: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
  },
  statsGrid: {
    gap: 12,
  },
  dashboardCard: {
    backgroundColor: '#191a24',
    borderWidth: 1,
    borderColor: '#343540',
    borderRadius: 16,
    padding: 22,
  },
  dashboardNumber: {
    color: '#ff4545',
    fontSize: 34,
    fontWeight: '900',
  },
  dashboardLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 5,
  },
  connectionCard: {
    backgroundColor: '#191a24',
    borderWidth: 1,
    borderColor: '#343540',
    borderRadius: 16,
    padding: 20,
    marginTop: 14,
  },
  connectionText: {
    color: '#55df91',
    fontSize: 17,
    fontWeight: '900',
    marginTop: 8,
  },
  warningText: {
    color: '#ffbd59',
  },
  input: {
    backgroundColor: '#20212a',
    color: '#fff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#343540',
  },
  multiline: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  primaryButton: {
    backgroundColor: '#e52b35',
    padding: 16,
    borderRadius: 11,
    alignItems: 'center',
    marginTop: 5,
  },
  secondaryButton: {
    backgroundColor: '#30313b',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 18,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#292a33',
  },
  newsItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#292a33',
  },
  itemInfo: {
    flex: 1,
    paddingRight: 10,
  },
  itemTitle: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  editButton: {
    backgroundColor: '#253c5b',
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 8,
  },
  editText: {
    color: '#8ec5ff',
    fontWeight: '800',
  },
  deleteButton: {
    backgroundColor: '#492027',
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 8,
  },
  deleteText: {
    color: '#ff737b',
    fontWeight: '800',
  },
});

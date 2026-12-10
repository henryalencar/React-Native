
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { Tabs, useFocusEffect } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';

import {
  Image,
  View,
  Text,
  StyleSheet,
  Animated,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTema } from '../../src/contexts/temaContext';

const CHAVE_USUARIO = '@myEntertainment:usuario';
const CHAVE_AVATAR = '@pixelCritic:avatar:';

// AVATARES DISPONÍVEIS
const AVATARES = [
  { id: 'gamer', emoji: '🎮', cor: '#6D28D9' },
  { id: 'raposa', emoji: '🦊', cor: '#EA580C' },
  { id: 'panda', emoji: '🐼', cor: '#475569' },
  { id: 'gato', emoji: '🐱', cor: '#DB2777' },
  { id: 'leao', emoji: '🦁', cor: '#CA8A04' },
  { id: 'alien', emoji: '👾', cor: '#7C3AED' },
  { id: 'robo', emoji: '🤖', cor: '#0284C7' },
  { id: 'coruja', emoji: '🦉', cor: '#92400E' },
  { id: 'sapo', emoji: '🐸', cor: '#16A34A' },
  { id: 'lobo', emoji: '🐺', cor: '#64748B' },
  { id: 'polvo', emoji: '🐙', cor: '#9333EA' },
  { id: 'unicornio', emoji: '🦄', cor: '#DB2777' },
  { id: 'astronauta-homem', emoji: '👨‍🚀', cor: '#1D4ED8' },
  { id: 'astronauta-mulher', emoji: '👩‍🚀', cor: '#9333EA' },
  { id: 'programador', emoji: '👨‍💻', cor: '#0369A1' },
  { id: 'programadora', emoji: '👩‍💻', cor: '#DB2777' },
  { id: 'artista-homem', emoji: '👨‍🎨', cor: '#C2410C' },
  { id: 'artista-mulher', emoji: '👩‍🎨', cor: '#BE185D' },
  { id: 'chef-homem', emoji: '👨‍🍳', cor: '#15803D' },
  { id: 'chef-mulher', emoji: '👩‍🍳', cor: '#CA8A04' },
  { id: 'mago', emoji: '🧙‍♂️', cor: '#166534' },
  { id: 'maga', emoji: '🧙‍♀️', cor: '#A21CAF' },
  { id: 'heroi', emoji: '🦸‍♂️', cor: '#B91C1C' },
  { id: 'heroina', emoji: '🦸‍♀️', cor: '#7C3AED' },
];

// ======================================
// LOGO ANIMADA
// ======================================

function LogoPixelCritic() {
  const escala = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animacao = Animated.loop(
      Animated.sequence([
        Animated.timing(escala, {
          toValue: 1.045,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(escala, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );

    animacao.start();

    return () => {
      animacao.stop();
    };
  }, [escala]);

  return (
    <View style={styles.containerLogo}>
      <Animated.View
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: escala }],
          shadowColor: '#A855F7',
          shadowOffset: {
            width: 0,
            height: 0,
          },
          shadowOpacity: 0.8,
          shadowRadius: 18,
          elevation: 12,
        }}
      >
        <Image
          source={require('../../src/assets/logoPixelCritic.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}

// ======================================
// ÍCONE PERSONALIZADO DO PERFIL
// ======================================

function IconePerfil({
  color,
  size,
}: {
  color: string;
  size: number;
}) {
  const [foto, setFoto] = useState<string | null>(null);

  const [avatar, setAvatar] = useState<
    (typeof AVATARES)[number] | null
  >(null);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      async function carregarImagemPerfil() {
        try {
          const dados = await AsyncStorage.getItem(CHAVE_USUARIO);

          if (!dados) {
            if (ativo) {
              setFoto(null);
              setAvatar(null);
            }
            return;
          }

          const usuario = JSON.parse(dados);

          const avatarSalvo = await AsyncStorage.getItem(
            `${CHAVE_AVATAR}${usuario.id}`
          );

          const avatarEncontrado = AVATARES.find(
            (item) => item.id === avatarSalvo
          );

          if (ativo) {
            setAvatar(avatarEncontrado || null);
            setFoto(usuario.foto || null);
          }
        } catch (erro) {
          console.log('Erro ao carregar ícone do perfil:', erro);

          if (ativo) {
            setAvatar(null);
            setFoto(null);
          }
        }
      }

      carregarImagemPerfil();

      return () => {
        ativo = false;
      };
    }, [])
  );

  if (avatar) {
    return (
      <View
        style={[
          styles.avatarTab,
          {
            width: size + 7,
            height: size + 7,
            backgroundColor: avatar.cor,
          },
        ]}
      >
        <Text style={styles.emojiTab}>
          {avatar.emoji}
        </Text>
      </View>
    );
  }

  if (foto) {
    return (
      <Image
        source={{ uri: foto }}
        style={[
          styles.fotoTab,
          {
            width: size + 7,
            height: size + 7,
          },
        ]}
      />
    );
  }

  return (
    <FontAwesome
      name="user"
      color={color}
      size={size}
    />
  );
}

// ======================================
// LAYOUT DAS ABAS
// ======================================

export default function LayoutAbas() {
  const { cores } = useTema();

  return (
    <Tabs
      screenOptions={{
        headerShown: true,

        headerTitle: () => <LogoPixelCritic />,

        headerTitleAlign: 'center',

        headerStyle: {
          backgroundColor: '#050308',
          height: 125,
        },

        headerShadowVisible: false,
        headerTintColor: '#FFFFFF',

        tabBarActiveTintColor: cores.primario,
        tabBarInactiveTintColor: cores.textoSecundario,

        tabBarStyle: {
          backgroundColor: cores.superficie,
          borderTopColor: cores.borda,
          borderTopWidth: 1,
          height: 65,
          paddingTop: 8,
          paddingBottom: 8,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome
              name="home"
              color={String(color)}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="explorar"
        options={{
          title: 'Explorar',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome
              name="compass"
              color={String(color)}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="colecao"
        options={{
          title: 'Coleção',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome
              name="bookmark"
              color={String(color)}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="comunidades"
        options={{
          title: 'Comunidades',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome
              name="users"
              color={String(color)}
              size={size}
            />
          ),
        }}
      />

      {/* ROTA ANTIGA MANTIDA, MAS FORA DA NAVEGAÇÃO */}
<Tabs.Screen
  name="listas"
  options={{
    href: null,
    headerShown: false,
    tabBarStyle: {
      display: 'none',
    },
  }}
/>

      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, size }) => (
            <IconePerfil
              color={String(color)}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}

// ======================================
// ESTILOS
// ======================================

const styles = StyleSheet.create({
  containerLogo: {
    width: '100%',
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },

  logo: {
    width: 230,
    height: 100,
  },

  avatarTab: {
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#A78BFA',
    overflow: 'hidden',
  },

  emojiTab: {
    fontSize: 19,
  },

  fotoTab: {
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#A78BFA',
  },
});

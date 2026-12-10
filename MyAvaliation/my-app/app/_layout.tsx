
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import {
  TemaProvider,
  useTema,
} from '../src/contexts/temaContext';

import {
  IdiomaProvider,
} from '../src/contexts/idiomaContext';

import {
  FavoritosProvider,
} from '../src/contexts/favoritosContext';

function Navegacao() {
  const { tema } = useTema();

  return (
    <>
      <StatusBar
        style={tema === 'escuro' ? 'light' : 'dark'}
      />

      <Stack
        screenOptions={{
          headerShown: false,
        }}
      />
    </>
  );
}

export default function LayoutPrincipal() {
  return (
    <TemaProvider>
      <IdiomaProvider>
        <FavoritosProvider>
          <Navegacao />
        </FavoritosProvider>
      </IdiomaProvider>
    </TemaProvider>
  );
}

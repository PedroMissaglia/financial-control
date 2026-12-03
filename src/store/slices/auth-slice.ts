import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { autenticar } from '@/app/services/usuarios';
import type { UsuarioPublico } from '@/data/usuarios';

interface AuthState {
  usuario: UsuarioPublico | null;
  loading: boolean;
}

const initialState: AuthState = {
  usuario: null,
  loading: true,
};

export const loginThunk = createAsyncThunk('auth/login', async ({ email, senha }: { email: string; senha: string }) => {
  const result = await autenticar(email, senha);

  if (!result.success || !result.data) {
    throw new Error(result.message ?? 'E-mail ou senha inválidos');
  }

  return result.data;
});

export const logoutThunk = createAsyncThunk('auth/logout', async () => {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionReady(state, action: PayloadAction<UsuarioPublico | null>) {
      state.usuario = action.payload;
      state.loading = false;
    },
  },
  extraReducers: builder => {
    builder.addCase(loginThunk.fulfilled, (state, action) => {
      state.usuario = action.payload;
      state.loading = false;
    });
    builder.addCase(logoutThunk.fulfilled, state => {
      state.usuario = null;
      state.loading = false;
    });
  },
});

export const { sessionReady } = authSlice.actions;
export const authReducer = authSlice.reducer;

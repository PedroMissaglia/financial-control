'use client';

import { useEffect, useRef, useState } from 'react';

import { fetchProfile, saveProfile } from '@/app/services/profiles';
import { TransacoesFilters } from '@/components/transacoes-filters';
import { normalizeTransacoesPageSize } from '@/data/dashboard-profile';
import { loadMfExpose, MF_TRANSACOES_URL, type TransacoesMfMountProps } from '@/lib/load-mf-remote';
import {
  MF_TRANSACOES_PAGE_META,
  MF_TRANSACOES_PAGE_SIZE,
  type MfTransacoesPageMetaDetail,
  type MfTransacoesPageSizeDetail,
} from '@/lib/mf-events';
import { FILTROS_VAZIOS } from '@/lib/transacao-filters';
import { useFiltroTransacoes } from '@/lib/use-filtro-transacoes';
import { useAppDispatch, useAppSelector, useAuth } from '@/store/hooks';
import { syncTransacoesFiltros, syncTransacoesPageSize } from '@/store/slices/dashboard-slice';

type MfListElement = HTMLElement & TransacoesMfMountProps;

const FILTROS_SAVE_DELAY_MS = 400;

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function TransacoesMicrofrontend() {
  const dispatch = useAppDispatch();
  const { usuario } = useAuth();
  const pageSize = useAppSelector(state => state.dashboard.transacoesPageSize);
  const hostRef = useRef<HTMLDivElement>(null);
  const mfNodeRef = useRef<MfListElement | null>(null);
  const unmountRef = useRef<(() => void) | undefined>(undefined);
  const filtrosSaveTimerRef = useRef<number | null>(null);
  const perfilPronto = useRef(false);
  const [mode, setMode] = useState<'loading' | 'remote' | 'error'>('loading');
  const { aplicados, exibicao, alterar, hidratar } = useFiltroTransacoes(FILTROS_VAZIOS);
  const [total, setTotal] = useState(0);
  const [totalUnfiltered, setTotalUnfiltered] = useState(0);

  useEffect(() => {
    if (!usuario?.id) return;

    void fetchProfile(usuario.id).then(profile => {
      dispatch(syncTransacoesPageSize(profile.transacoesPageSize));
      hidratar(profile.transacoesFiltros);
      perfilPronto.current = true;
    });
  }, [dispatch, hidratar, usuario?.id]);

  useEffect(() => {
    if (!perfilPronto.current || !usuario?.id) return;
    dispatch(syncTransacoesFiltros(aplicados));

    if (filtrosSaveTimerRef.current != null) {
      window.clearTimeout(filtrosSaveTimerRef.current);
    }

    const usuarioId = usuario.id;
    filtrosSaveTimerRef.current = window.setTimeout(() => {
      void fetchProfile(usuarioId).then(profile => {
        void saveProfile({ ...profile, transacoesFiltros: aplicados });
      });
    }, FILTROS_SAVE_DELAY_MS);
  }, [aplicados, dispatch, usuario?.id]);

  useEffect(() => {
    return () => {
      if (filtrosSaveTimerRef.current != null) {
        window.clearTimeout(filtrosSaveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onPageSize = (event: Event) => {
      const next = normalizeTransacoesPageSize((event as CustomEvent<MfTransacoesPageSizeDetail>).detail?.pageSize);
      if (!usuario?.id) return;

      dispatch(syncTransacoesPageSize(next));
      void fetchProfile(usuario.id).then(profile => {
        void saveProfile({ ...profile, transacoesPageSize: next });
      });
    };

    window.addEventListener(MF_TRANSACOES_PAGE_SIZE, onPageSize);
    return () => {
      window.removeEventListener(MF_TRANSACOES_PAGE_SIZE, onPageSize);
    };
  }, [dispatch, usuario?.id]);

  useEffect(() => {
    function onMeta(event: Event) {
      const detail = (event as CustomEvent<MfTransacoesPageMetaDetail>).detail;
      if (!detail) return;
      setTotal(detail.total);
      setTotalUnfiltered(detail.totalUnfiltered);
    }

    window.addEventListener(MF_TRANSACOES_PAGE_META, onMeta);
    return () => window.removeEventListener(MF_TRANSACOES_PAGE_META, onMeta);
  }, []);

  useEffect(() => {
    const element = hostRef.current;
    if (!element) return;

    let cancelled = false;

    async function mountRemote() {
      const maxRounds = 5;

      for (let round = 0; round < maxRounds; round += 1) {
        if (cancelled) return;

        try {
          const remote = await loadMfExpose('./Transacoes');
          if (cancelled) return;
          if (!remote) throw new Error('O módulo ./Transacoes não exportou mount()');

          const host = hostRef.current;
          if (!host) throw new Error('O container do microfrontend ainda não está no DOM');

          const maybeUnmount = await remote.mount(host, {
            filtros: FILTROS_VAZIOS,
            pageSize,
          });
          if (cancelled) {
            maybeUnmount?.();
            return;
          }
          unmountRef.current = maybeUnmount;
          mfNodeRef.current = host.querySelector('mf-transacoes-list') as MfListElement | null;
          setMode('remote');
          return;
        } catch (error) {
          if (cancelled) return;
          if (round === maxRounds - 1) {
            console.warn('Microfrontend Angular indisponível.', error);
            setMode('error');
            return;
          }
          await sleep(2000);
        }
      }
    }

    void mountRemote();

    return () => {
      cancelled = true;
      mfNodeRef.current = null;
      unmountRef.current?.();
      unmountRef.current = undefined;
    };
    // O mount acontece uma vez. Filtros e pageSize entram pelos efeitos abaixo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode !== 'remote' || !mfNodeRef.current) return;
    mfNodeRef.current.filtros = { ...aplicados };
  }, [aplicados, mode]);

  useEffect(() => {
    if (mode !== 'remote' || !mfNodeRef.current) return;
    mfNodeRef.current.pageSize = pageSize;
  }, [pageSize, mode]);

  return (
    <div>
      <TransacoesFilters filtros={exibicao} total={totalUnfiltered} visiveis={total} onChange={alterar} />

      <p className="fc-caption mb-3 font-semibold">Tabela de transações</p>

      {mode === 'loading' && (
        <p className="text-muted-foreground mb-4 text-sm" role="status">
          Carregando listagem de transações...
        </p>
      )}
      {mode === 'error' && (
        <p className="text-muted-foreground mb-4 text-sm" role="alert">
          O microfrontend de transações não respondeu em {MF_TRANSACOES_URL}. Verifique se o serviço mf-transacoes está
          em execução.
        </p>
      )}
      <div ref={hostRef} hidden={mode !== 'remote'} />
    </div>
  );
}

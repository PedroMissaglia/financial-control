'use client';

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { debounceTime, distinctUntilChanged, of, Subject, switchMap } from 'rxjs';

import { filtrarTransacoes, type FiltroTransacao, normalizarTermoBusca, type Transacao } from '@/domain/transacao';

type AcaoFiltro =
  | { type: 'hidratar'; filtros: FiltroTransacao }
  | { type: 'filtrar'; termo: string }
  | { type: 'definir'; filtros: FiltroTransacao };

function reducer(state: FiltroTransacao, action: AcaoFiltro): FiltroTransacao {
  switch (action.type) {
    case 'hidratar':
      return action.filtros;
    case 'filtrar':
      return { ...state, busca: action.termo };
    case 'definir':
      return action.filtros;
    default:
      return state;
  }
}

export function useFiltroTransacoes(inicial: FiltroTransacao, itens: Transacao[] = []) {
  const [aplicados, dispatch] = useReducer(reducer, inicial);
  const [rascunho, setRascunho] = useState(inicial.busca);
  const busca$ = useRef(new Subject<string>());
  const itensRef = useRef(itens);
  const aplicadosRef = useRef(aplicados);

  useEffect(() => {
    itensRef.current = itens;
    aplicadosRef.current = aplicados;
  }, [itens, aplicados]);

  useEffect(() => {
    const inscricao = busca$.current
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(termo => {
          const busca = normalizarTermoBusca(termo);
          const lista = filtrarTransacoes(itensRef.current, { ...aplicadosRef.current, busca });
          return of({ busca, lista });
        }),
      )
      .subscribe(({ busca, lista }) => {
        void lista;
        dispatch({ type: 'filtrar', termo: busca });
      });

    return () => inscricao.unsubscribe();
  }, []);

  const listaDerivada = useMemo(() => filtrarTransacoes(itens, aplicados), [itens, aplicados]);

  const alterar = useCallback(
    (next: FiltroTransacao) => {
      setRascunho(next.busca);
      if (next.busca !== rascunho) {
        busca$.current.next(next.busca);
        dispatch({ type: 'definir', filtros: { ...next, busca: aplicados.busca } });
        return;
      }
      dispatch({ type: 'definir', filtros: next });
    },
    [aplicados.busca, rascunho],
  );

  const hidratar = useCallback((filtros: FiltroTransacao) => {
    setRascunho(filtros.busca);
    dispatch({ type: 'hidratar', filtros });
  }, []);

  return {
    aplicados,
    exibicao: { ...aplicados, busca: rascunho },
    listaDerivada,
    alterar,
    hidratar,
  };
}

export class RegraNegocioError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RegraNegocioError';
  }
}

export class AcessoNegadoError extends Error {
  constructor(message = 'Você não pode alterar esta transação') {
    super(message);
    this.name = 'AcessoNegadoError';
  }
}

export class NaoEncontradoError extends Error {
  constructor(message = 'Transação não encontrada') {
    super(message);
    this.name = 'NaoEncontradoError';
  }
}

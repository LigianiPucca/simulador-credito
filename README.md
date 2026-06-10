# 💳 Simulador de Crédito

Simulador de propostas de crédito bancário e cooperativas, desenvolvido em React.

## ✨ Funcionalidades

- **5 produtos de crédito**: Pessoal, Consignado, Veículo, Imobiliário e Capital de Giro
- **Parâmetros ajustáveis**: valor, entrada, prazo e taxa de juros via sliders
- **Dois sistemas de amortização**: Tabela Price e SAC
- **Resultado detalhado**: parcela, total pago, juros, CET e IOF estimados
- **Tabela de parcelas**: evolução completa mês a mês

## 🚀 Como rodar localmente

```bash
# Instalar dependências
npm install

# Rodar em desenvolvimento
npm start

# Gerar build de produção
npm run build
```

Acesse em: `http://localhost:3000`

## 🌐 Deploy no GitHub Pages

```bash
npm install --save-dev gh-pages
```

Adicione ao `package.json`:
```json
"homepage": "https://<seu-usuario>.github.io/simulador-credito",
"scripts": {
  "predeploy": "npm run build",
  "deploy": "gh-pages -d build"
}
```

Depois:
```bash
npm run deploy
```

## ⚠️ Aviso

Simulação meramente ilustrativa. IOF e CET são estimativas. Consulte um gerente para proposta oficial.

## 📄 Licença

MIT

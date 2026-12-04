🥗 NutriFlow • Controle de Dieta e Calorias

Uma aplicação web completa, intuitiva e responsiva para registro diário de refeições, cálculo de calorias e acompanhamento de macronutrientes.

📌 Sobre o Projeto

O NutriFlow é um gerenciador de dieta pessoal focado em ajudar usuários a acompanhar seu consumo diário de calorias e distribuição de macronutrientes (proteínas, carboidratos e gorduras). A ferramenta permite o controle por datas, ajuste de metas diárias, registro de refeições por categorias (Café da Manhã, Almoço, Lanche, Jantar) e anotações sobre treinos, hidratação e saciedade.

O projeto é 100% client-side, funcionando diretamente no navegador sem dependência de servidores ou bancos de dados externos, salvando todas as informações via localStorage.

✨ Funcionalidades

📊 Painel de Resumo Diário:

Cálculo dinâmico de calorias consumidas, saldo restante e porcentagem da meta.

Barra de progresso visual com alertas de limites (quase lá, excedido).

Distribuição de macronutrientes (Proteínas, Carboidratos e Gorduras).

🥗 Gestão de Refeições & Sugestões Rápidas:

Divisão por refeições: Café da Manhã, Almoço, Lanche e Jantar.

Banco de alimentos rápidos pré-cadastrados com cálculo proporcional automático por quantidade.

Cadastro de alimentos com porção, unidade de medida, calorias e macronutrientes opcionais.

📝 Anotações da Dieta:

Registro de observações categorizadas (Diário, Hidratação, Saciedade, Treino, Nutricionista).

📅 Navegação Temporal:

Alternância entre dias passados e futuros com seletor de data e botões de atalho.

🎨 Personalização Visual:

Suporte a Modo Claro e Modo Noturno (Dark Mode).

5 opções de cores de destaque (Esmeralda, Oceano, Índigo, Terracota, Framboesa).

📱 Experiência Mobile (App-like):

Navegação por abas inferiores (Resumo, Refeições, Notas).

Formulário de alimentos em formato Bottom Sheet Drawer.

🖨️ Exportação e Relatórios:

Suporte nativo a impressão/exportação em PDF com cabeçalho formatado para relatório diário.

📁 Estrutura do Projeto

nutriflow/
├── NutriFlow.html        # Estrutura HTML da aplicação
├── style/
│   └── style.css         # Estilos CSS, tokens de temas, animações e responsividade
├── script/
│   └── script.js        # Regras de negócio, cálculos, manipulação do DOM e storage
└── README.md             # Documentação do projeto


🚀 Como Executar o Projeto

Clone o repositório:

git clone https://github.com/SeuUsuario/NutriFlow.git
cd NutriFlow


Abra a aplicação:

Dê um duplo clique no arquivo NutriFlow.html para abrir diretamente no navegador.

Ou utilize a extensão Live Server no VS Code.

🛠️ Tecnologias Utilizadas

HTML5: Marcação semântica, estrutura responsiva e suporte a telas de impressão.

CSS3: Variáveis CSS (Design Tokens), Flexbox, CSS Grid e animações suaves.

JavaScript (ES6+): Programação modular e orientada a eventos com persistência via localStorage.

📄 Licença

Este projeto está sob a licença MIT. Fique à vontade para utilizar, modificar e contribuir.

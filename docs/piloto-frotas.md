# Piloto do Sudi no Frotas web

A integração foi preparada para a versão ALPHA do repositório `suporteud/frotas-lojasud`, na revisão `d47d0bef254b7ca51f6a085bdaa313557fe27ea9`. Use uma cópia isolada e contas fictícias. A ALPHA e a versão em produção podem divergir. Confira as alterações antes de integrar.

## Onde ficam os dados

Todos os navegadores falam com o PHP do Frotas pelo próprio endereço HTTPS. O PHP valida a sessão com `require_auth()` e encaminha apenas a lista de sistemas e as mensagens para uma instância privada do Sudi na mesma máquina. As credenciais do Frotas ficam no PHP. O Sudi mantém um único arquivo SQLite, com identificadores separados por conversa e sistema. Os dados operacionais do Frotas continuam no banco do próprio Frotas.

O histórico identifica a conversa por uma chave temporária. Ainda não há associação à conta do funcionário, recuperação do chat por login ou transferência ao vivo para um atendente. Ao sair, a interface descarta o rascunho, as mensagens exibidas e a chave. O histórico no servidor segue o [prazo de guarda](historico.md).

## Como reproduzir em teste

1. Use um servidor de testes com Node.js 24, PHP com cURL e disco local persistente. Coloque a pasta do Sudi fora da pasta publicada pelo servidor web. Se a hospedagem tiver apenas PHP, este piloto precisará de adaptação para um serviço privado separado.
2. Na pasta do Sudi, rode `npm ci` e `npm test`. Configure o servidor em um terminal Linux com uma pasta privada exclusiva do teste.

```bash
export SUDI_HOST=127.0.0.1 PORT=19406 SUDI_IA=off
export SUDI_DADOS_DIR="$HOME/.sudi-frotas-piloto"
npm start
```

3. Configure a variável de ambiente `SUDI_PORT=19406` no **processo PHP** do Frotas de teste. Confira se está disponível em `getenv('SUDI_PORT')`. A porta do Node deve permanecer privada. O endereço 127.0.0.1 pressupõe que PHP e Node compartilham a mesma rede local da máquina.
4. Na raiz de uma cópia limpa do Frotas ALPHA, crie uma branch. Ajuste o caminho do Sudi conforme o local onde extraiu o pacote. Se já existir um arquivo do Sudi ou o patch não se aplicar, revise as diferenças antes de prosseguir.

```bash
set -e
SUDI=/caminho/para/Suporte-online
git switch -c teste/sudi-frotas
git apply --check "$SUDI/docs/frotas-alpha.patch"
test ! -e src/sudi.js
git apply "$SUDI/docs/frotas-alpha.patch"
cp "$SUDI/public/sudi.js" src/sudi.js
git status --short
```

5. Revise os três arquivos do Frotas. O `index.html` carrega o balão, `src/sudi.js` é a cópia do widget e `api/sudi.php` valida a sessão e encaminha as duas rotas. Mantenha a cópia do widget sincronizada ao atualizar o Sudi. Nunca copie a pasta privada, o servidor Node ou o arquivo de ambiente para a raiz web.
6. Entre no Frotas com uma conta de teste, abra o balão e escreva “esqueci minha senha”. Confira a resposta, saia, entre novamente e verifique se o chat começa vazio. Informe “erro 500 ao salvar” e confira a fila. Teste também **Trocar sistema**. A tela genérica do Sudi continua oferecendo a seleção inicial.
7. No servidor do Sudi, em outro terminal na mesma pasta, use o mesmo valor de `SUDI_DADOS_DIR` e rode `npm run --silent triagem -- verificar`. Valide a identidade do banco antes de planejar a atividade. Uma tarefa em outra máquina precisa de acesso autorizado ao mesmo serviço e armazenamento. Copiar o projeto ou o arquivo SQLite não mantém a fila sincronizada. Não altere o banco fixado de uma atividade existente para experimentar o piloto.

## Antes de publicar

Valide a sessão real, expiração, permissões, uso em celular e comportamento do cache na versão de destino. Aplique limites de requisições, confira o aviso de privacidade, a retenção, as permissões de arquivo e a restauração do backup. Mantenha o Node protegido, pois ele possui rotas administrativas sem autenticação e permite chamadas de outras origens. O piloto não inclui a publicação, os aplicativos nativos ou um agendamento. Para reverter, remova a inclusão do script e os dois arquivos novos em uma revisão do Frotas e desative a configuração do PHP. Preserve o histórico conforme a política de guarda.

## Se a equipe escolher PostgreSQL

O navegador pode continuar usando as mesmas rotas. Será preciso adaptar o armazenamento do Sudi, inclusive histórico, triagem e verificação da fila. Primeiro teste a migração em uma cópia privada, confira identificadores e totais de conversas, mensagens e revisões. Na troca, pause as gravações, faça backup consistente, valide a nova base e o acesso da atividade antes de retomar. Mantenha um plano de retorno. O piloto usa somente SQLite.

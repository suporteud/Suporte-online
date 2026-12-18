# Triagem interna de chamados

O Sudi registra uma conversa por atendimento. Sempre que chega uma mensagem, revisa os sinais nas falas do usuário e guarda uma classificação local. Perguntas normais também ficam disponíveis na fila. Prioridade alta é um alerta para a equipe verificar. Não comprova falha.

## Configurar a atividade no Codex

1. Inicie o Sudi com `npm start` na máquina que recebe as conversas. Deixe o servidor em execução durante a triagem. O banco padrão fica em `data/privado/conversas.sqlite`. Para usar outra pasta local, configure `SUDI_DADOS_DIR` com o mesmo caminho absoluto privado nos dois processos.
2. No terminal do responsável, dentro do projeto, rode `npm run --silent triagem -- verificar`. O resultado contém o identificador do banco e a confirmação de leitura e escrita. Use `npm run --silent triagem -- instrucoes` para gerar o [texto da atividade](agendamento-codex.md) já vinculado ao banco. Guarde o identificador na atividade, fora do repositório.
3. No Codex, escolha uma execução com acesso ao mesmo arquivo privado e cole o texto gerado. A cada rodada, os comandos `agendada` exigem o identificador fixado. A atividade pode começar a cada 15 minutos, com até 20 conversas por rodada. Antes de liberar conversas reais, confirme a política de privacidade da empresa. O Codex processa os textos lidos e pode registrá-los na atividade.
4. Para testar a atividade sem ler conversas, execute apenas `npm run --silent triagem -- agendada BANCO verificar` no agendamento, trocando BANCO pelo identificador fixado. Só prossiga se `servidorAtivo` e `leituraEscrita` forem verdadeiros. Depois use o texto completo. Uma falha é diferente de uma fila vazia.

### Como funciona a verificação

Cada comando agendado confere o UUID e grava um desafio aleatório temporário no SQLite. O processo do servidor precisa responder pelo mesmo arquivo em até cinco segundos. A verificação não cria mensagens nem altera decisões. O identificador continua igual depois de reiniciar o servidor. Trata-se de uma checagem operacional, não de autenticação. Um banco copiado com outro servidor rodando também pode responder. Por isso a tarefa nunca deve iniciar sua própria cópia do Sudi.

O mesmo nome de ambiente ou caminho em outra máquina não compartilha dados. Se a execução na nuvem usar uma instância isolada, rode a atividade na máquina do servidor ou em um contexto com acesso ao mesmo armazenamento local. Não publique arquivos privados em imagens compartilhadas, não sincronize o SQLite em uso pelo Git e não use o banco diretamente em um compartilhamento de rede.

Esta triagem não requer chave de API nem servidor web adicional. A frequência e as permissões pertencem ao agendamento do Codex. As opções anteriores de IA para responder no balão são independentes.

## Revisão do responsável

No terminal privado do servidor, rode `npm run chamados` para listar os chamados. Copie o identificador e rode `npm run chamados -- ID` substituindo ID pelo número completo. A análise aparece junto da conversa; as mensagens citadas são marcadas com asterisco.

- Enter deixa para depois.
- **CONFIRMAR** registra a conclusão do responsável de que existe um problema.
- **DESCARTAR** registra que a suspeita foi descartada.
- **MAIS DADOS** registra a necessidade de esclarecimento. Não envia uma pergunta ao usuário.

O acesso ao terminal deve ser exclusivo da equipe autorizada. A revisão é interativa. A separação entre comandos reduz o risco de erro, mas não substitui controle de acesso do sistema operacional. Quem pode alterar o banco diretamente tem poder sobre a fila. Não há autenticação individual de revisores nesta versão.

## Continuidade e privacidade

A análise do Codex substitui a preliminar local e continua pendente de revisão humana. Duas execuções simultâneas não conseguem gravar dois pareceres na mesma revisão. Uma nova mensagem invalida um parecer em preparação e reabre o chamado. Decisões humanas anteriores ficam associadas à revisão e à última mensagem abrangida. Chamados e decisões são apagados junto com a conversa pelo prazo do [histórico](historico.md).

Todos os sistemas seguem a mesma regra. Nenhuma decisão altera código ou envia e-mail. Não há integração com produção, ação no sistema de origem ou resposta automática do responsável. O bot do chat continua atendendo normalmente.

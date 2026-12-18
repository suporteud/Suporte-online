# Histórico do Sudi

## O que é gravado

A primeira mensagem real cria uma conversa no SQLite local em `data/privado/conversas.sqlite`.
O menu e a saudação automática não geram atendimentos. Cada envio concluído grava em uma transação a pergunta e a resposta textual, em ordem, com data e hora UTC, autoria, fonte e indicação de dúvida sem resposta. Não são capturados anexos, mensagens enviadas no WhatsApp, a página visitada nem confirmações de leitura.

Fechar e reabrir o balão na mesma página mantém a conversa. Recarregar a página ou escolher outro sistema começa outra, inclusive ao voltar para o sistema anterior. Não há identificação do funcionário, retomada entre dispositivos ou resposta humana dentro do balão nesta versão.

## Como funciona a integração

- O widget usa `POST /api/chat` com `sistema` e `inicio: true` para buscar a saudação, sem gravar. A mensagem real leva `sistema` e `mensagem`.
- A resposta traz uma chave aleatória de continuidade no campo `conversa`. O widget a mantém em memória e a repete nos próximos envios. Trate-a como segredo. O banco guarda só o hash. O ID interno para consulta pela equipe é diferente.
- O servidor confere o sistema e a chave. Uma chave desconhecida, encerrada ou de outro sistema recebe HTTP 409. O servidor busca as últimas oito mensagens para a IA opcional e ignora históricos enviados pelo cliente.
- `conversas` contém ID, sistema, hash, criação, última atualização e estado. `bot` indica conversa automática. `encaminhada` indica que o contato foi oferecido, sem confirmar que a pessoa chamou no WhatsApp. Os estados `em_atendimento` e `encerrada` estão reservados.
- `mensagens` permite autores `usuario`, `sudi` e futuramente `atendente`, com campo `atendente_id`. O usuário não pode definir autor via chat.
- Para o app futuro, implementar autenticação de usuários e equipe, autorização por sistema e conversa, atribuição de responsável, envio com identificação verificada, entrega das mensagens ao widget e encerramento. Nunca embarcar o banco ou uma chave administrativa no aplicativo.

## Privacidade e operação

O diretório privado fica fora do Git e da pasta pública. Quem tem acesso aos arquivos da máquina pode ler o SQLite. Não há criptografia própria do banco. O servidor mascara alguns formatos de telefone, documento, e-mail e segredo identificado. Texto livre ainda pode conter dados pessoais. Não cole históricos reais em exemplos, testes ou no repositório público.

Por padrão, após 30 dias sem atividade a conversa e todas as suas mensagens são excluídas na próxima limpeza. Ajuste `SUDI_HISTORICO_DIAS` de 1 a 3650 no ambiente e reinicie. A limpeza ocorre na abertura do banco e a cada hora com o servidor ligado. Arquivos antigos e backups exigem política separada.

Para uso real, valide o aviso, a finalidade, os acessos e o prazo com a empresa. Configure armazenamento persistente e protegido para o diretório privado, política de backup e exclusão, HTTPS, controle de acesso e limites de requisições. Se a instância temporária for descartada sem volume persistente, o histórico se perde. Não exponha a API de teste diretamente na internet.

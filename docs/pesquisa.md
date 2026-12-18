# Perguntas para ampliar o Sudi

A pesquisa separa os procedimentos documentados no Frotas dos temas de mercado. As perguntas desta lista são exemplos criados para revisão. Não são transcrições de funcionários. Confirme se a função existe, qual perfil tem acesso e qual é a versão antes de publicar uma resposta. Não informe credenciais nem dados reais nos testes.

## Fontes consultadas

- [Frotas Lojas UD, revisão 0e79509](https://github.com/suporteud/frotas-lojasud/tree/0e79509d312f3dd1664496785bda6eefbcae8bce/docs) — única referência para as 18 orientações novas do Frotas. Consulte Ponto_Frotas.md, Rastreamento_v4.38.md, Autorizacoes_e_Excel_v4.37.md, Edicao_Apuracao_v4.37.1.md e Visao_Geral.md. O campo `referencia` indica o documento principal de cada item novo. A versão instalada pela empresa precisa ser conferida.
- [Geolocalização](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API), [permissões](https://developer.mozilla.org/en-US/docs/Web/API/Permissions_API) e [estado da conexão](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine) da MDN — permissões do navegador e diferença entre estar conectado a uma rede e conseguir chegar ao servidor.
- Documentação pública Odoo 18, consultada como referência de temas comuns. [Autenticação](https://github.com/odoo/documentation/blob/18.0/content/applications/general/users/2fa.rst), [ponto](https://github.com/odoo/documentation/blob/18.0/content/applications/hr/attendances/check_in_check_out.rst), [serviços de frota](https://github.com/odoo/documentation/blob/18.0/content/applications/hr/fleet/service.rst), [acidentes](https://github.com/odoo/documentation/blob/18.0/content/applications/hr/fleet/accidents.rst) e [custos](https://github.com/odoo/documentation/blob/18.0/content/applications/hr/fleet/cost_analysis.rst).
- Odoo 18 sobre [ponto de venda](https://github.com/odoo/documentation/blob/18.0/content/applications/sales/point_of_sale.rst), [pagamentos](https://github.com/odoo/documentation/blob/18.0/content/applications/sales/point_of_sale/payment_methods.rst), [códigos de barras](https://github.com/odoo/documentation/blob/18.0/content/applications/inventory_and_mrp/barcode.rst) e [separação, embalagem e despacho](https://github.com/odoo/documentation/blob/18.0/content/applications/inventory_and_mrp/inventory/shipping_receiving/daily_operations/delivery_three_steps.rst). Esses materiais não comprovam fluxos específicos de Gestão UD, JRetail, MICROWOK CLOUD, Expedição ou Fullfilmit.

## Como avaliar

O arquivo [avaliacao.json](../server/avaliacao.json) tem 67 pares de pergunta e título esperado. As frases diferem das 94 variações de treino em [frotas.json](../data/faq/frotas.json). Foram usadas para ajustar e testar a busca. O resultado nessa lista mede regressões, sem estimar a taxa real no atendimento. A lista abaixo serve para coletar regras que ainda faltam, identificar casos ambíguos e testar novas situações. Em cada grupo, as primeiras quatro perguntas são básicas, as quatro seguintes são operacionais e as últimas quatro envolvem exceções.

## 1. Primeiro acesso e Gestão UD

- Que nome eu digito para entrar?
- O link abre no celular ou preciso instalar alguma coisa?
- Como vejo em qual loja estou?
- Como saio da conta em um computador compartilhado?
- Por que o botão fica cinza mesmo com os campos preenchidos?
- Entrei na loja errada. Como troco sem perder o que digitei?
- Outra pessoa vê uma opção que não aparece para mim. Quem libera?
- Como peço acesso para um funcionário novo?
- Mudei de setor e ainda vejo informações da loja antiga. A quem aviso?
- O aplicativo de verificação ficou no celular antigo. Como recupero o acesso?
- Apareceu uma tentativa de acesso que não reconheço. Como aviso a equipe?
- Duas pessoas alteraram o mesmo registro. Como sei qual versão ficou salva?

## 2. Celular, navegador e internet

- Onde ligo a localização?
- Como volto para a tela anterior sem fechar tudo?
- Onde encontro o arquivo que baixei?
- Como faço uma captura de tela sem mostrar dados pessoais?
- Apertei em bloquear quando o navegador pediu localização. Onde reviso isso?
- O Wi-Fi está conectado, mas o sistema não abre. O que posso conferir?
- Como vejo se estou usando a versão certa do aplicativo?
- Minha câmera abre no celular, mas não dentro do sistema. O que verifico?
- O sinal caiu quando apertei Salvar. Como descubro se a operação chegou?
- O GPS funciona no mapa, mas a posição aparece errada no navegador. O que informar?
- Troquei de aparelho com operações pendentes. Como evito perder registros?
- Só uma filial está sem acesso. Que informações ajudam a localizar a falha?

## 3. Frotas, veículos e segurança

- Onde encontro a placa do veículo que vou usar?
- O que é odômetro?
- Onde vejo a data da próxima revisão?
- Como identifico quem está com a chave?
- Como informo um pneu furado quando estou fora da base?
- Como envio imagens de uma batida depois que estou em segurança?
- Recebi um veículo com risco na pintura. Como documento a situação?
- A quilometragem anterior está maior que a atual. Quem corrige?
- Que canal oficial devo acionar em um acidente com feridos?
- Como registrar troca de motorista no meio da rota sem alterar o histórico?
- Como comparar os custos de oficina de dois veículos por quilômetro rodado?
- Como tratar uma cobrança de reparo que pode estar coberta pela garantia?

## 4. Frotas, viagens e abastecimento

- Qual é a primeira parada da minha rota?
- Onde vejo o telefone de quem vai receber a carga?
- Como sei se já posso abastecer?
- Onde aparece o valor autorizado?
- O endereço da entrega mudou. Como peço a atualização?
- O posto emitiu um cupom ilegível. Como peço uma segunda via?
- O cliente não estava no endereço. Onde registro a tentativa?
- Como aviso que preciso retornar com parte da carga?
- A autorização venceu durante a fila do posto. Qual é o procedimento?
- Como conciliar uma nota que cobre abastecimentos de veículos diferentes?
- A viagem começou no mês passado. Qual período entra na prestação de contas?
- O rastreador ficou sem sinal entre duas entregas. Quem valida o trecho?

## 5. Frotas, jornada e valores

- Onde vejo quantas horas trabalhei hoje?
- Preciso marcar a saída para o almoço?
- Onde mando o comprovante do pedágio?
- O que significa competência no meu relatório?
- Trabalhei em duas lojas no mesmo dia. Como confiro as batidas?
- Meu horário atravessou a meia-noite. Em qual dia procuro a saída?
- O motorista esqueceu o telefone. Como o gestor registra a ocorrência?
- Como consultar o andamento do pedido de correção?
- Duas marcações apareceram depois de voltar o sinal. Qual delas vale?
- O mês já fechou e o atestado foi corrigido. Quem revisa o bônus?
- Uma despesa saiu no cartão e também em dinheiro. Como investigar a duplicidade?
- O valor no extrato é diferente do comprovante reimpresso. Que documentos conferir?

## 6. Sistema JRetail (RS), caixa e vendas

- Como abro o caixa?
- Onde consulto o preço sem iniciar uma venda?
- Como removo um produto que passei duas vezes?
- Como imprimo a segunda via do recibo?
- Como divido o pagamento entre cartão e dinheiro?
- O cliente desistiu antes de pagar. Como encerro a venda?
- O produto está sem etiqueta. Como localizo o código?
- Como trocar o operador durante o intervalo?
- O cartão foi aprovado e o caixa travou. Como evitar cobrança em dobro?
- O cliente mostrou o PIX, mas o caixa não confirmou. Quem confere?
- Como fazer uma devolução parcial de uma venda com desconto?
- O fechamento tem diferença entre dinheiro contado e registrado. Como conferir?

## 7. MICROWOK CLOUD, cadastros e relatórios

- Como procuro um produto pelo nome?
- Onde confiro se um cliente já está cadastrado?
- Como escolher a filial certa para o relatório?
- Onde vejo a quantidade disponível em estoque?
- Como exporto um relatório para uma planilha?
- Cadastrei um produto com a unidade errada. Quem pode ajustar?
- Como encontro os documentos lançados ontem?
- Qual é a diferença entre saldo disponível e saldo reservado?
- O relatório da matriz não bate com a soma das filiais. Quais filtros revisar?
- Uma importação parou na metade. Como identificar os registros já gravados?
- O mesmo cliente tem dois cadastros com movimentação. Como tratar isso?
- Como rastrear quem alterou o preço e a partir de qual data passou a valer?

## 8. APP EXPEDIÇÃO

- Onde vejo o que preciso separar?
- Como leio a etiqueta com o celular?
- Como descubro em qual doca colocar a caixa?
- Onde vejo quantos volumes faltam?
- O leitor apitou duas vezes. Como confiro a quantidade?
- A etiqueta rasgou. Posso imprimir outra?
- O endereço está vazio. Como sinalizo falta de produto?
- Separei a cor errada. Como desfaço a leitura?
- Duas pessoas começaram a separar o mesmo pedido. Como conciliar?
- O volume foi lido no carregamento errado. Como pedir a correção?
- Um pedido foi cancelado com a carga já lacrada. Quem libera a retirada?
- A conferência acabou sem internet. Como confirmar se todos os volumes sincronizaram?

## 9. APP FULLFILMIT

- Como encontro o pedido pelo número?
- Onde vejo qual produto vai na caixa?
- Como sei qual etiqueta pertence ao pedido?
- Onde indico que terminei de embalar?
- Posso dividir o pedido em dois pacotes?
- A etiqueta está com o endereço antigo. O que faço?
- Falta um item do kit. Como aviso a equipe?
- O produto veio com o código apagado. Como confiro a variação?
- O marketplace cancelou o pedido depois da emissão da etiqueta. Quem resolve?
- O estoque foi reservado duas vezes para o mesmo pedido. Como investigar?
- O rastreio diz entregue, mas o cliente abriu reclamação. Como reunir evidências?
- Como conciliar uma devolução parcial que voltou com um número de série diferente?

## 10. Atendimento, privacidade e falhas

- Você é uma pessoa ou um robô?
- Como faço para falar com a equipe?
- Onde vejo o horário do suporte?
- Escolhi o sistema errado. Como troco?
- Posso mandar uma foto da tela aqui?
- Quem consegue ler o que escrevi?
- O que acontece com a conversa se eu fechar a página?
- Como acompanho uma dúvida que registrei ontem?
- Enviei uma senha por engano. Como peço ajuda para proteger minha conta?
- Como peço a exclusão de uma conversa com informações pessoais?
- Se eu mudar de sistema, o atendente recebe a conversa anterior?
- Como informar uma falha intermitente sem enviar dados de clientes?

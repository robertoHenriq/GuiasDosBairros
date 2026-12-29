reset role;
set teste.uid = '';
insert into public.locais (cidade, bairro, nome, categoria, endereco, telefone, lat, lon, status)
values ('joao-pessoa', 'tambau', 'Farmácia Parceira', 'Farmácia', 'Rua Manual, 1', '111', -7.1150, -34.8230, 'aprovado');
select public.importar_empresas('joao-pessoa', '[
  {"nome":"Drogaria Parceira","categoria":"Farmácia","bairro":"tambau","endereco":"Outra rua, 9","telefone":"999","lat":-7.11505,"lon":-34.82305,"placeId":"ChIJ_a","nota":4.5},
  {"nome":"Loja Nova","categoria":"Outro","bairro":"tambau","endereco":"Rua Nova, 2","lat":-7.1160,"lon":-34.8240,"placeId":"ChIJ_b"},
  {"nome":"Ruim","categoria":"Outro","bairro":"nao-existe","endereco":"Rua X, 1","lat":-7.1,"lon":-34.8}]');
select public.confere((select endereco = 'Rua Manual, 1' and telefone = '111' and nome = 'Farmácia Parceira'
  and place_id = 'ChIJ_a' and nota = 4.5 from public.locais where nome = 'Farmácia Parceira'), 'importacao nao sobrescreve manual');
select public.confere((select status = 'pendente' and origem = 'importado' from public.locais where place_id = 'ChIJ_b'), 'novo entra pendente');
select public.importar_empresas('joao-pessoa', '[{"nome":"Loja Nova 2","categoria":"Outro","bairro":"tambau","endereco":"Rua Nova, 3","lat":-7.1160,"lon":-34.8240,"placeId":"ChIJ_b"}]');
select public.confere((select count(*) = 1 and min(endereco) = 'Rua Nova, 3' from public.locais where place_id = 'ChIJ_b'), 'place_id atualiza sem duplicar');
set role anon;
call public.deve_falhar($c$ select public.importar_empresas('joao-pessoa', '[]') $c$);
set role authenticated;
call public.deve_falhar($c$ select public.importar_empresas('joao-pessoa', '[]') $c$);
reset role;
\echo TESTES DE IMPORTACAO PASSARAM

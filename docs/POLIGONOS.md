# Contornos e validação dos bairros

Os polígonos de João Pessoa usados pelo guia são aproximados. Eles vêm de um arquivo
geográfico comunitário e não substituem a planta oficial da Prefeitura ou levantamento
cartográfico cadastral.

- A validação mantém o ponto fora do bairro como erro fatal.
- Pontos ligeiramente fora podem gerar aviso quando estiverem dentro da tolerância
  configurada por `PONTO_TOLERANCIA_GRAUS` (padrão `0.002`).
- Execute `PONTO_TOLERANCIA_GRAUS=0.001 npm run validar` para ajustar uma obra ou revisão.
- O painel informa no formulário quando a coordenada fica fora do polígono atual.

Preparação para melhoria futura: guardar uma fonte oficial por bairro, uma edição manual
do contorno e uma revisão humana antes de substituir o GeoJSON atual.

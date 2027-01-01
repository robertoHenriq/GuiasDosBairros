'use client';

import { useActionState, useState, useCallback, useEffect } from 'react';
import type { EstadoLocal, ValoresLocal } from '@/app/painel/acoes';
import SeletorLocalizacao from './SeletorLocalizacao';

// Categorias sugeridas para autocompletar (em ordem de uso comum)
const CATEGORIAS_SUGERIDAS = [
  'Restaurante', 'Café', 'Padaria', 'Mercado', 'Farmácia', 'Roupa', 'Eletrônicos',
  'Móveis', 'Automotivo', 'Beleza', 'Saúde', 'Educação', 'Serviços', 'Outro',
  'Posto de combustível', 'Posto de gasolina', 'Posto Shell', 'Posto Petrobras',
  'Posto Ipiranga', 'Posto BR', 'Posto Raízen', 'Posto de gasolina', 'Posto diesel',
  'Supermercado', 'Hipermercado', 'Minimercado', 'Mercearia', 'Lanchonete',
  'Hamburgueria', 'Pizzaria', 'Sushi', 'Japonês', 'Italiano', 'Mexicano',
  'Academia', 'Clínica', 'Hospital', 'Consultório', 'Dentista', 'Veterinário',
  'Advogado', 'Contador', 'Engenheiro', 'Arquiteto', 'Psicólogo',
  'Escola', 'Creche', 'Universidade', 'Curso', 'Idiomas',
  'Hotel', 'Pousada', 'Hostel', 'Motéis', 'Alojamento',
  'Banco', 'Lotérica', 'Correios', 'Cartório', 'Prefeitura',
  'Salão', 'Barbearia', 'Estética', 'Massagem', 'Spa',
  'Academia', 'Crossfit', 'Yoga', 'Pilates', 'Personal trainer',
  'Mecânica', 'Elétrica', 'Funilaria', 'Pneus', 'Lavagem',
  'Pet shop', 'Agropecuária', 'Jardinagem', 'Construção',
  'Ferragens', 'Tinta', 'Elétrica', 'Hidráulica', 'Moveis',
  'Decoração', 'Iluminação', 'Eletrodomésticos', 'Celulares',
  'Informática', 'Games', 'Livraria', 'Papelaria', 'Presentes',
  'Flores', 'Velas', 'Artesanato', 'Brinquedos', 'Roupas infantis',
  'Sapatos', 'Bolsas', 'Acessórios', 'Joias', 'Relógios',
  'Ótica', 'Auditiva', 'Ortopedia', 'Fisioterapia', 'Fonoaudiólogo',
  'Terapeuta', 'Nutricionista', 'Personal', 'Massoterapeuta',
  'Advocacia', 'Contabilidade', 'Seguros', 'Corretora', 'Imobiliária',
  'Taxis', 'Motorista', 'Transporte', 'Mudança', 'Frete',
  'Delivery', 'Motoboy', 'Encomendas', 'Logística',
  'Eventos', 'Buffet', 'Decorador', 'Fotógrafo', 'Filmagem',
  'Música', 'DJ', 'Banda', 'Sonorização', 'Iluminação',
  'Limpeza', 'Dedetização', 'Desentupimento', 'Vigilância',
  'Segurança', 'Portaria', 'Limpeza pública', 'Jardinagem pública',
  'Outro',
];

interface Props {
  acao: (anterior: EstadoLocal, form: FormData) => Promise<EstadoLocal>;
  bairros: { slug: string; nome: string }[];
  categorias: string[];
  inicial: ValoresLocal;
  modo: 'criar' | 'editar';
}

export default function FormLocal({ acao, bairros, categorias, inicial, modo }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  const valores = estado.valores ?? inicial;
  const [coordenadas, setCoordenadas] = useState(inicial.coordenadas);
  const [mostrarMapa, setMostrarMapa] = useState(false);
  const [emDestaque, setEmDestaque] = useState(inicial.emDestaque === 'true');

  // Categorias filtradas para sugestão
  const [categoriaInput, setCategoriaInput] = useState(valores.categoria ?? '');

  // Sincroniza categoriaInput quando os valores mudam (ex: ao editar um ponto existente)
  useEffect(() => {
    setCategoriaInput(valores.categoria ?? '');
  }, [valores.categoria]);

  const categoriasFiltradas = CATEGORIAS_SUGERIDAS.filter((c) =>
    c.toLowerCase().includes(categoriaInput.toLowerCase())
  ).slice(0, 8);

  // Campos obrigatórios para verificar progresso
  const camposObrigatorios = [
    { chave: 'nome', label: 'Nome do local', preenchido: !!valores.nome?.trim() },
    { chave: 'tipo', label: 'Tipo (Estabelecimento/Serviço)', preenchido: !!valores.tipo },
    { chave: 'bairro', label: 'Bairro', preenchido: !!valores.bairro?.trim() },
    { chave: 'categoria', label: 'Categoria', preenchido: !!valores.categoria?.trim() },
    { chave: 'endereco', label: 'Endereço', preenchido: !!valores.endereco?.trim() },
    { chave: 'coordenadas', label: 'Localização no mapa', preenchido: !!valores.coordenadas?.trim() },
  ];

  const preenchidos = camposObrigatorios.filter((c) => c.preenchido).length;
  const progresso = Math.round((preenchidos / camposObrigatorios.length) * 100);
  const camposFaltando = camposObrigatorios.filter((c) => !c.preenchido).map((c) => c.label);

  const lidarCategoriaInput = useCallback((evento: React.ChangeEvent<HTMLInputElement>) => {
    setCategoriaInput(evento.target.value);
  }, []);

  const selecionarCategoria = useCallback((categoria: string) => {
    setCategoriaInput(categoria);
  }, []);

  return (
    <form action={enviar} className="form-painel" noValidate>
      {estado.erro && <p className="mensagem-painel erro" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="mensagem-painel sucesso" role="status">Local salvo com sucesso.</p>}

      {/* Indicador de progresso */}
      <div className="progresso-cadastro">
        <div className="progresso-titulo">
          <span>Preenchimento do cadastro</span>
          <span className="progresso-numero">{progresso}%</span>
        </div>
        <div className="progresso-barra">
          <div
            className="progresso-preenchido"
            style={{ width: `${progresso}%` }}
            role="progressbar"
            aria-valuenow={progresso}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
        {camposFaltando.length > 0 && (
          <div className="progresso-faltando">
            <span>⚠️ Ainda falta: </span>
            <span>{camposFaltando.join(', ')}</span>
          </div>
        )}
      </div>

      <p className="ajuda-form">Preencha os campos abaixo. Campos obrigatórios são marcados com <span className="obrigatorio">*</span>.</p>

      <div className="campos-painel">
        <label className="campo-largo">
          <span className="label-com-obrigatorio">Nome do local <span className="obrigatorio">*</span></span>
          <input name="nome" required minLength={2} maxLength={120} defaultValue={valores.nome}
            placeholder="Ex.: Unidade de Saúde da Família" />
        </label>

        <label>
          <span className="label-com-obrigatorio">O que você está cadastrando? <span className="obrigatorio">*</span></span>
          <select name="tipo" required defaultValue={valores.tipo}>
            <option value="comercio">Estabelecimento (comércio, empresa)</option>
            <option value="servico_publico">Serviço ou espaço público</option>
          </select>
        </label>

        <label>
          <span className="label-com-obrigatorio">Bairro <span className="obrigatorio">*</span></span>
          <select name="bairro" required defaultValue={valores.bairro}>
            <option value="" disabled>Selecione o bairro</option>
            {bairros.map((bairro) => <option key={bairro.slug} value={bairro.slug}>{bairro.nome}</option>)}
          </select>
        </label>

        <label>
          <span className="label-com-obrigatorio">Categoria <span className="obrigatorio">*</span></span>
          <div className="campo-categoria-com-sugestao">
            <input
              name="categoria"
              required
              value={categoriaInput}
              onChange={(e) => {
                lidarCategoriaInput(e);
                // Quando o usuário seleciona uma opção do datalist, o valor do input muda
                // e o onChange já captura. Para garantir a seleção correta, também
                // verificamos se o valor digitado corresponde a uma categoria existente.
                const valorDigitado = e.target.value;
                const categoriaEncontrada = categoriasFiltradas.find(
                  (c) => c.toLowerCase() === valorDigitado.toLowerCase()
                );
                if (categoriaEncontrada) {
                  setCategoriaInput(categoriaEncontrada);
                }
              }}
              list="categorias-sugeridas"
              placeholder="Ex.: Posto de combustível, Restaurante, Escola..."
              autoComplete="off"
            />
            <datalist id="categorias-sugeridas">
              {categoriasFiltradas.map((cat) => (
                <option key={cat} value={cat} />
              ))}
              {categorias.map((cat) => (
                <option key={`existente-${cat}`} value={cat} />
              ))}
            </datalist>
            <small className="dica-categoria">
              Digite para sugerir (ex.: "Posto" → Posto de combustível)
            </small>
          </div>
        </label>

        <label className="campo-largo">
          <span className="label-com-obrigatorio">Endereço <span className="obrigatorio">*</span></span>
          <input name="endereco" required minLength={5} maxLength={200} defaultValue={valores.endereco}
            placeholder="Rua, número e complemento" />
        </label>
      </div>

      <fieldset className="grupo-form">
        <legend>Localização</legend>
        <label>
          <span className="label-com-obrigatorio">Latitude, longitude <span className="obrigatorio">*</span></span>
          <input name="coordenadas" required placeholder="-7.11510, -34.82310" value={coordenadas}
            onChange={(evento) => setCoordenadas(evento.target.value)} />
        </label>
        <button type="button" className="botao-secundario painel-mapa"
          onClick={() => setMostrarMapa((mostrar) => !mostrar)}>
          {mostrarMapa ? 'Fechar mapa' : coordenadas ? 'Ajustar marcador no mapa' : 'Marcar no mapa'}
        </button>
        {mostrarMapa && <SeletorLocalizacao valor={coordenadas} aoAlterar={setCoordenadas} />}
        <small>Clique no local ou arraste o marcador. As coordenadas são preenchidas automaticamente.</small>
      </fieldset>

      <details className="opcoes-form">
        <summary>Contato e informações adicionais <span>opcional</span></summary>
        <div className="campos-painel">
          <label>Telefone<input name="telefone" type="tel" maxLength={30} defaultValue={valores.telefone} /></label>
          <label>WhatsApp (DDD e número)<input name="whatsapp" type="tel" inputMode="numeric"
            placeholder="83999998888" defaultValue={valores.whatsapp} /></label>
          <label>Horário<input name="horario" maxLength={500} placeholder="Seg a sex, 8h às 17h"
            defaultValue={valores.horario} /></label>
          <label>Site (URL HTTPS)<input name="site" type="url" placeholder="https://exemplo.com.br"
            defaultValue={valores.site} /></label>
          <label>Instagram (link do perfil)<input name="instagram" type="url"
            placeholder="https://instagram.com/perfil" defaultValue={valores.instagram} /></label>
          <label>Imagem (URL HTTPS)<input name="imagem" type="url"
            placeholder="https://exemplo.com/fachada.jpg" defaultValue={valores.imagem} /></label>
          <label className="campo-largo">Descrição<textarea name="descricao" rows={4} maxLength={2000}
            defaultValue={valores.descricao} placeholder="Informações úteis para quem vai visitar." /></label>
        </div>
      </details>

      <fieldset className="controle-destaque">
        <legend>Setor de destaque</legend>
        <label className="controle-destaque-ativo">
          <input type="checkbox" name="em_destaque" checked={emDestaque}
            onChange={(evento) => setEmDestaque(evento.target.checked)} />
          Exibir este local em destaque
        </label>
        {emDestaque && (
          <div className="campos-painel">
            <label>Posição no ranking (opcional)
              <input name="ordem_destaque" type="number" min={1} max={999}
                defaultValue={valores.posicaoDestaque} placeholder="Ex.: 1" />
            </label>
            <label>Texto do selo (opcional)
              <input name="rotulo_destaque" maxLength={40}
                defaultValue={valores.rotuloDestaque} placeholder="Destaque, Recomendado..." />
            </label>
          </div>
        )}
        <small className="texto-opcional">A posição menor aparece primeiro dentro dos filtros escolhidos.</small>
      </fieldset>

      <div className="campos-painel">
        <label>Plano comercial
          <select name="plano" defaultValue={valores.plano || 'basico'}>
            <option value="basico">Básico</option>
            <option value="destaque">Destaque</option>
            <option value="premium">Premium</option>
          </select>
        </label>
        <label className="controle-destaque-ativo">
          <input type="checkbox" name="ativo" defaultChecked={valores.ativo !== 'false'} />
          Comércio ativo no guia
        </label>
        <label>Status da publicação
          <select name="status" required defaultValue={valores.status}>
            <option value="aprovado">Publicado</option>
            <option value="pendente">Rascunho / pendente</option>
            <option value="rejeitado">Não publicar</option>
          </select>
        </label>
      </div>

      <button className="botao-principal" disabled={enviando}>
        {enviando ? 'Salvando…' : modo === 'criar' ? 'Cadastrar local' : 'Salvar alterações'}
      </button>
    </form>
  );
}

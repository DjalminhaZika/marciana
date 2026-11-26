const formulario = document.querySelector('form');
const cabecalho = document.querySelector('h2');
const imagem = document.querySelector('img');
const modelo = 'https://via.placeholder.com/220x140?text=';
let espera;
let selecionado;

const ler = () => JSON.parse(localStorage.getItem('produtos_traficcar')) || [];
const gravar = produtos => localStorage.setItem('produtos_traficcar', JSON.stringify(produtos));

function sortear() {
  const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: 4 }, () => letras[Math.floor(Math.random() * letras.length)]).join('');
}

function buscar(termo, figura) {
  clearTimeout(espera);
  termo = termo.trim();
  figura.onerror = null;

  if (!termo) {
    figura.src = modelo + 'Sem+Foto';
    return;
  }

  const substituir = () => figura.src = modelo + encodeURIComponent(termo);

  espera = setTimeout(async () => {
    try {
      const endereco = `https://pt.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(termo)}&gsrlimit=1&prop=pageimages&piprop=thumbnail&pithumbsize=400&format=json&origin=*`;
      const dados = await (await fetch(endereco)).json();
      const miniatura = Object.values(dados.query?.pages || {})[0]?.thumbnail?.source;

      if (miniatura) {
        figura.src = miniatura;
      } else {
        figura.onerror = () => {
          figura.onerror = null;
          substituir();
        };
        figura.src = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(termo)}.jpg`;
      }
    } catch {
      substituir();
    }
  }, 300);
}

function navegar(secao) {
  document.querySelectorAll('section').forEach(parte => parte.classList.toggle('ativa', parte.id === secao));
  if (secao === 'lista') listar();
}

function novo() {
  formulario.reset();
  formulario.codigo.value = sortear();
  cabecalho.textContent = 'CADASTRE SEU CARRO AQUI:';
  buscar('', imagem);
  navegar('cadastro');
}

function validar({ nome, descricao, preco, foto }) {
  const erro =
    !nome || !descricao || !preco || !foto ? 'Nenhum dos campos poderá ser vazio!' :
    nome.length < 5 ? 'O nome do produto não pode ter menos de 5 caracteres!' :
    !(Number(preco) > 0) ? 'O preço aceitará apenas números válidos!' :
    foto.length > 10 ? 'O nome da imagem (campo foto) deverá ter no máximo 10 caracteres!' :
    '';

  if (erro) alert(erro);
  return !erro;
}

function salvar() {
  const produto = Object.fromEntries([...new FormData(formulario)].map(([campo, valor]) => [campo, valor.trim()]));
  if (!validar(produto)) return;

  const produtos = ler();
  const posicao = produtos.findIndex(item => item.codigo === produto.codigo);

  if (posicao < 0) produtos.push(produto);
  else produtos[posicao] = produto;

  gravar(produtos);
  alert(posicao < 0 ? 'Produto cadastrado com sucesso!' : 'Produto alterado com sucesso!');
  navegar('lista');
}

function listar() {
  document.querySelector('tbody').innerHTML = ler().map(produto => `
    <tr>
      <td>${produto.codigo}</td>
      <td>${produto.nome}</td>
      <td>${produto.descricao}</td>
      <td>
        <button class="editar" onclick="editar('${produto.codigo}')">Editar</button>
        <button class="excluir" onclick="excluir('${produto.codigo}')">Excluir</button>
      </td>
    </tr>`).join('');
}

function editar(codigo) {
  const produto = ler().find(item => item.codigo === codigo);
  for (const campo in produto) formulario[campo].value = produto[campo];

  cabecalho.textContent = 'ALTERAÇÃO DE PRODUTO';
  buscar(produto.foto, imagem);
  navegar('cadastro');
}

function excluir(codigo) {
  selecionado = codigo;
  const produto = ler().find(item => item.codigo === codigo);
  const cartao = document.querySelector('article');

  cartao.innerHTML = `
    <img alt="Foto Produto">
    <div>
      <p><strong>Código:</strong> ${produto.codigo}</p>
      <p><strong>Produto:</strong> ${produto.nome}</p>
      <p><strong>Descrição:</strong> ${produto.descricao}</p>
      <p><strong>Preço:</strong> R$ ${produto.preco}</p>
    </div>`;

  buscar(produto.foto, cartao.querySelector('img'));
  navegar('exclusao');
}

function confirmar() {
  if (confirm('Deseja realmente excluir o produto?')) {
    gravar(ler().filter(item => item.codigo !== selecionado));
    alert('Produto excluído com sucesso!');
  }
  navegar('lista');
}

formulario.foto.oninput = () => buscar(formulario.foto.value, imagem);
novo();

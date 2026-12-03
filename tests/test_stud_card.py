"""Testes do gerador do card do stud (python -m unittest discover -s tests). A internet é simulada."""
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tools'))
import stud_card  # noqa: E402

DEN = '<a href="/breed/4321">Breed</a> <a href="/breed/9999">outro</a>'
LOBO = """<html><head><title>Kuro G2 &amp; amigo |:| Wolvden</title></head><body>
<img src="https://wolf.wolvden.com/x/abc.4321.7.png">
<div>Base Ash (85.5%) Base Genetics</div><div>Eyes Amber Skin</div>
<div>Mutation Piebald: Brindle Secondary Mutation None Tertiary Mutation</div>
<div>Albinism Carrier</div><div>Stud Price 12 GC 345 SC Items Applied</div></body></html>"""


class TextoTest(unittest.TestCase):
    def test_text_of_tira_tags_junta_espacos_e_desfaz_entidades(self):
        self.assertEqual(stud_card.text_of('<b>Kuro</b>\n  &amp;   <i>Ryu</i>'), 'Kuro & Ryu')

    def test_field_le_o_valor_entre_o_rotulo_e_o_proximo(self):
        texto = 'Eyes Amber Skin Dark'
        self.assertEqual(stud_card.field(texto, 'Eyes', 'Skin'), 'Amber')
        self.assertEqual(stud_card.field(texto, 'Tail', 'Skin'), '')


class ChipsTest(unittest.TestCase):
    def base(self, **extra):
        d = {'name': 'Kuro', 'mutation': '', 'secondary': '', 'carriers': [], 'eyes': '', 'base': ''}
        d.update(extra)
        return d

    def test_geracao_mutacoes_portadores_olhos_e_base_em_ordem(self):
        d = self.base(name='Kuro G2', mutation='Piebald: Brindle', secondary='None', carriers=['Albinism'], eyes='Amber', base='Ash')
        self.assertEqual(stud_card.chips(d), ['Gen 2', 'Piebald Brindle', 'Albinism Carrier', 'Amber eyes', 'Ash'])

    def test_nbw_sem_geracao_e_no_maximo_seis_etiquetas(self):
        d = self.base(name='Lobo NBW', mutation='A', secondary='B', carriers=['C', 'D', 'E'], eyes='F', base='G')
        chips = stud_card.chips(d)
        self.assertEqual(chips[0], 'NBW')
        self.assertEqual(len(chips), 6)


class ScrapeTest(unittest.TestCase):
    def test_le_o_primeiro_breed_da_den_e_os_dados_do_lobo(self):
        paginas = {stud_card.DEN: DEN, 'https://www.wolvden.com/wolf/4321': LOBO}
        with mock.patch.object(stud_card, 'get', side_effect=lambda url, binary=False: paginas[url]):
            d = stud_card.scrape()
        self.assertEqual(d['id'], '4321')
        self.assertEqual(d['name'], 'Kuro G2 & amigo')
        self.assertEqual(d['image'], 'https://wolf.wolvden.com/x/abc.4321.7.png')
        self.assertEqual(d['base'], 'Ash')
        self.assertEqual(d['eyes'], 'Amber')
        self.assertEqual(d['mutation'], 'Piebald: Brindle')
        self.assertEqual(d['carriers'], ['Albinism'])
        self.assertEqual((d['price_gc'], d['price_sc']), ('12', '345'))
        self.assertEqual(d['breed_url'], 'https://www.wolvden.com/breed/4321')

    def test_den_sem_breed_para_com_mensagem(self):
        with mock.patch.object(stud_card, 'get', return_value='<html>vazia</html>'):
            with self.assertRaises(SystemExit):
                stud_card.scrape()


if __name__ == '__main__':
    unittest.main()

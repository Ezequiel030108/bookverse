#!/usr/bin/env python3
"""Auditoria somente leitura das capas em estoque do feed público.
Uso: python -m pip install Pillow; python scripts/auditar-capas.py > capas.csv
Não modifica o catálogo, banco, estoque nem solicita credenciais.
"""
import csv, io, sys, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

HOST = "bookverse.com.br"
NS = {"g": "http://base.google.com/ns/1.0"}
def baixar(url, limite):
    u = urllib.parse.urlsplit(url)
    if u.scheme != "https" or u.netloc not in (HOST, "www."+HOST):
        raise ValueError("URL não pertence à BookVerse")
    with urllib.request.urlopen(url, timeout=15) as resp:
        final = urllib.parse.urlsplit(resp.geturl())
        if final.scheme != "https" or final.netloc not in (HOST, "www."+HOST):
            raise ValueError("redirecionamento fora da BookVerse")
        dados = resp.read(limite + 1)
        if len(dados) > limite:
            raise ValueError("resposta maior que o limite")
        return dados
def conferir(item):
    get = lambda k: item.findtext("g:"+k, "", NS)
    linha = [get("id"), get("title"), get("image_link")]
    try:
        with Image.open(io.BytesIO(baixar(linha[2], 6_000_000))) as im:
            w, h = im.size
        return linha + [w, h, "ABAIXO DO MÍNIMO" if min(w,h) < 500 else "OK"]
    except Exception as e:
        return linha + ["", "", "ERRO: " + str(e)]
def main():
    root = ET.fromstring(baixar("https://"+HOST+"/feed.xml", 5_000_000))
    itens = [i for i in root.findall("./channel/item") if i.findtext("g:availability", "", NS) == "in_stock"]
    writer = csv.writer(sys.stdout, delimiter=";")
    writer.writerow(["id", "título", "URL", "largura", "altura", "resultado"])
    with ThreadPoolExecutor(max_workers=4) as pool:
        writer.writerows(pool.map(conferir, itens))
if __name__ == "__main__":
    main()

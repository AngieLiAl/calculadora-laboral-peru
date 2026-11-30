import type { Norma } from "./dinero";

/** Normas citadas en los resultados, con enlace a un texto oficial. */
export const NORMAS = {
  gratificacion: {
    nombre: "Ley 27735 y D.S. 005-2002-TR",
    url: "https://cdn.www.gob.pe/uploads/document/file/3321103/guia_gratificaciones.pdf",
  },
  bonificacion: {
    nombre: "Ley 30334 (bonificación extraordinaria)",
    url: "https://cdn.www.gob.pe/uploads/document/file/3321103/guia_gratificaciones.pdf",
  },
  cts: {
    nombre: "TUO de la Ley de CTS, D.S. 001-97-TR",
    url: "https://cdn.www.gob.pe/uploads/document/file/229267/TUO_Compensacion_por_Tiempo_de_Servicios_-_D.S_001-97-TR.pdf",
  },
  vacaciones: {
    nombre: "D. Leg. 713 y D.S. 012-92-TR",
    url: "https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=110007",
  },
  indemnizacion: {
    nombre: "TUO del D. Leg. 728, D.S. 003-97-TR (arts. 34, 38 y 76)",
    url: "https://www2.congreso.gob.pe/sicr/cendocbib/con4_uibd.nsf/BE35EA4B0DF56C0A05257E2200538D4C/$FILE/1_DECRETO_SUPREMO_003_27_03_1997.pdf",
  },
  mype: {
    nombre: "TUO D.S. 013-2013-PRODUCE y Ley 32353",
    url: "https://leyes.congreso.gob.pe/Documentos/2021_2026/ADLP/Texto_Consolidado/32353-TXM.pdf",
  },
  rentaQuinta: {
    nombre: "Ley del Impuesto a la Renta (arts. 46 y 53) y su Reglamento (arts. 40 y 41)",
    url: "https://www.sunat.gob.pe/legislacion/renta/regla/cap10.pdf",
  },
  onp: {
    nombre: "Sistema Nacional de Pensiones (13 %)",
    url: "https://orientacion.sunat.gob.pe/08-tasa-y-calculo-del-aporte-al-snp-onp",
  },
  afp: {
    nombre: "Comisiones y primas del SPP (SBS)",
    url: "https://www.sbs.gob.pe/app/spp/empleadores/comisiones_spp/paginas/comision_prima.aspx",
  },
  horasExtras: {
    nombre: "TUO D.S. 007-2002-TR, art. 10",
    url: "https://cdn.www.gob.pe/uploads/document/file/7248257/6199835-como-calcular-horas-extras.pdf",
  },
} satisfies Record<string, Norma>;

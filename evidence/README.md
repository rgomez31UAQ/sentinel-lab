# Evidencias

Este directorio permanece **vacío hasta la fase de implementación**. Una evidencia
solo se agrega cuando la prueba se ejecutó realmente.

## Convención

```text
evidence/
├── cloud/                     Security List, ufw status, wg show
├── segmentacion/              Pruebas negativas T-10 a T-19
├── soc/                       Alertas, dashboards, consultas
├── incidentes/                INC-YYYYMMDD-NN.md
└── YYYY-MM-DD/                Agrupación por sesión de pruebas
    └── T-32_nmap_scan/
        ├── captura.png
        ├── salida.txt
        └── nota.md
```

## Regla

Un caso marcado como aprobado en `docs/pruebas/MATRIZ_PRUEBAS.md` debe tener su carpeta
aquí. Si no existe la evidencia, el caso está `N/E`, no aprobado.

## Datos que nunca se incluyen

- Contraseñas, tokens, llaves privadas.
- Direcciones IP públicas propias.
- Nombres de usuarios reales.
- Capturas con datos personales.

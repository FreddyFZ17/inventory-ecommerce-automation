# Framework de Automatización de Mi Tienda y Ecommerce con Playwright

## 📋 Descripción

Este framework de automatización está diseñado para realizar pruebas end-to-end (E2E) en la aplicacion de inventario Mi Tienda y su Ecommerce. Utiliza Playwright con TypeScript para proporcionar una solución robusta y escalable para la automatización de pruebas.

## 🚀 Características Principales

- **Multi-navegador**: Soporte para Chrome, Firefox, Safari y dispositivos móviles
- **Arquitectura modular**: Separacion de la logica, los flujos y los test como tambien los datos
- **Fixtures dinámicos**: Datos de prueba configurables y reutilizables
- **Integración API**: Combinación de pruebas UI y API para mayor cobertura
- **Reportes detallados**: Generación automática de reportes HTML con trazas y videos
- **Configuración flexible**: Adaptable para diferentes entornos (De momento solo funciona en local)

## 📁 Estructura del Proyecto

```
automation/
├── fixtures/                    # Datos de prueba
│   ├── ecommerce/              # Datos específicos para ecommerce
│   │   ├── data.json
│   │   └── dinamicData.json
│   └── miTienda/               # Datos específicos para Mi Tienda
│       ├── data.json
│       └── dinamicData.json
├── support/                    # Utilidades y acciones del framework
│   ├── actions/               # Acciones genéricas
│   ├── api/                   # Acciones de API
│   ├── login/                 # Acciones específicas de login
│   ├── salesFlowBusiness/     # Lógica de negocio para flujo de ventas
│   ├── salesFlowEcommerceBusiness/ # Lógica de negocio para ecommerce
│   └── utils.ts               # Utilidades generales
├── tests/                     # Tests automatizados
│   ├── e2e/                   # Tests end-to-end
│   │   ├── login/             # Tests de autenticación
│   │   └── salesFlow/         # Tests de flujo de ventas
│   └── api/                   # Tests de API
├── playwright.config.ts       # Configuración de Playwright
└── package.json              # Dependencias del proyecto
```

## 🛠️ Instalación

### Prerrequisitos

- Node.js (versión 16 o superior)
- npm o yarn
- Git

### Pasos de Instalación

1. **Clonar el repositorio**

   ```bash
   git clone https://github.com/FreddyFZ17/inventory-ecommerce-automation.git
   cd automation
   ```

2. **Instalar dependencias**

   ```bash
   npm install
   ```

3. **Instalar navegadores de Playwright**
   ```bash
   npx playwright install
   ```

## ⚙️ Configuración

### Variables de Entorno

El framework está configurado para trabajar con diferentes entornos. Las URLs y credenciales se pueden configurar en los archivos de fixtures:

- `fixtures/miTienda/data.json` - Configuración para Mi Tienda
- `fixtures/ecommerce/data.json` - Configuración para Ecommerce

### Configuración de Playwright

El archivo `playwright.config.ts` incluye:

- **Navegadores soportados**: Chrome, Firefox, Safari, dispositivos móviles
- **Modo headless**: Configurado en `false` para desarrollo
- **Timeouts**: 5 minutos por defecto
- **Reportes**: HTML con trazas y videos habilitados
- **Paralelización**: Habilitada para ejecución eficiente

## 🧪 Ejecución de Tests

### Comandos Básicos

```bash
# Ejecutar todos los tests
npx playwright test

# Ejecutar tests en modo UI
npx playwright test --ui

# Ejecutar tests específicos
npx playwright test tests/e2e/salesFlow/salesFlow.spec.ts

# Ejecutar tests en navegador específico
npx playwright test --project="Desktop Chrome"

# Ejecutar tests en modo headless
npx playwright test --headed=false
```

### Comandos Avanzados

```bash
# Ejecutar tests con retry en fallos
npx playwright test --retries=2

# Ejecutar tests con workers específicos
npx playwright test --workers=4

# Ejecutar tests con timeout personalizado
npx playwright test --timeout=600000

# Generar reporte HTML
npx playwright show-report
```

## 📊 Tipos de Tests

### 1. Tests E2E (End-to-End)

#### Flujo de Ventas (`salesFlow.spec.ts`)

- **Autenticación**: Login via API y UI
- **Configuración**: Unidades de medida, categorías, productos
- **Gestión de clientes**: Creación y validación
- **Punto de venta**: Configuración de POS
- **Proceso de venta**: Proformas, facturas, diferentes métodos de pago

#### Login (`loginMiTienda.spec.ts`)

- **Validación de credenciales**
- **Manejo de errores de autenticación**
- **Redirección post-login**

### 2. Tests de API

- **Autenticación API**
- **Validación de endpoints**
- **Manejo de respuestas y errores**

## 🔧 Fixtures y Datos

### Estructura de Datos

Los fixtures contienen toda la información necesaria para las pruebas:

```json
{
  "URL": "http://localhost:5174/",
  "email": "usuario@ejemplo.com",
  "password": "contraseña",
  "menuSection": {
    "dashboard": "Inicio",
    "product": "Productos",
    "sale": "Ventas"
  },
  "requiredCategories": {
    "ANALGESICOS": "Descripción de la categoría"
  }
}
```

### Datos Dinámicos

El framework incluye generación de datos dinámicos para:

- Productos aleatorios
- Clientes aleatorios
- Códigos SIAT únicos
- Información de facturación

## 🏗️ Arquitectura del Framework

### 1. Capa de Acciones (`support/actions/`)

- **Acciones genéricas**: Click, type, wait, etc.
- **Acciones específicas**: Login, navegación, formularios

### 2. Capa de API (`support/api/`)

- **Autenticación API**
- **CRUD operations**
- **Validación de respuestas**

### 3. Capa de Negocio (`support/salesFlowBusiness/`)

- **Lógica de flujo de ventas**
- **Gestión de productos y clientes**
- **Procesos de facturación**

### 4. Utilidades (`support/utils.ts`)

- **Funciones helper**
- **Validaciones comunes**
- **Manejo de fechas y datos**

## 📈 Reportes y Debugging

### Reportes HTML

```bash
npx playwright show-report
```

### Trazas y Videos

- **Traces**: Habilitados para todos los tests
- **Videos**: Grabación automática de ejecución
- **Screenshots**: Capturas en caso de fallo

### Debugging

```bash
# Modo debug con Playwright Inspector
npx playwright test --debug

# Ejecutar test específico en modo debug
npx playwright test salesFlow.spec.ts --debug
```

## 🔄 CI/CD Integration FALTA POR IMPLEMENTAR

### GitHub Actions (Ejemplo) FALTA POR IMPLEMENTAR

### Problemas Comunes

1. **Tests fallan por timeout**

   - Verificar conectividad de red
   - Ajustar timeouts en configuración
   - Revisar estado de la aplicación

2. **Elementos no encontrados**

   - Verificar selectores en archivos de fixtures
   - Revisar cambios en la UI de la aplicación
   - Actualizar selectores si es necesario

3. **Problemas de autenticación**
   - Verificar credenciales en fixtures
   - Revisar endpoints de API
   - Validar tokens de sesión

### Logs y Debugging

```bash
# Ejecutar con logs detallados
DEBUG=pw:api npx playwright test

# Ver logs de Playwright
npx playwright test --reporter=list
```

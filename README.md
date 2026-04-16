# Microservicio de Gestión de Grupos

Microservicio desarrollado en **NestJS** para la gestión de grupos con autenticación JWT y validación de permisos desde Supabase.

## Tabla de Contenidos

1. [Descripción](#descripción)
2. [Arquitectura](#arquitectura)
3. [Endpoints](#endpoints)
4. [Autenticación y Permisos](#autenticación-y-permisos)
5. [Configuración de Variables de Entorno](#configuración-de-variables-de-entorno)
6. [Estructura del Proyecto](#estructura-del-proyecto)
7. [Ejemplos de Uso](#ejemplos-de-uso)
8. [Integración con API Gateway Fastify](#integración-con-api-gateway-fastify)
9. [Ejecutar el Proyecto](#ejecutar-el-proyecto)

---

## Descripción

Este microservicio proporciona una API REST para la gestión de grupos, incluyendo:

- Crear, leer, actualizar y eliminar grupos
- Agregar y remover miembros de grupos
- Asignar permisos a grupos
- Validación de permisos mediante JWT

**Tecnologías:**

- **Framework:** NestJS
- **Base de datos:** PostgreSQL (via Supabase)
- **Autenticación:** JWT
- **Documentación:** Swagger/OpenAPI
- **Plataforma:** Express (compatible con Fastify para API Gateway)

---

## Arquitectura

### Flujo de Autenticación

```
1. Cliente → Envía JWT en Header: Authorization: Bearer <token>
2. JWT Strategy → Valida token y extrae permisos_globales (UUIDs)
3. Supabase → Traduce UUIDs a nombres de permisos
4. Permissions Guard → Verifica permisos requeridos
5. Controller → Ejecuta endpoint si tiene permisos
```

### Estructura de Permisos

Los permisos se almacenan en la tabla `permisos` de Supabase:

| Permiso        | Descripción                            |
| -------------- | -------------------------------------- |
| `superadmin`   | Acceso total al sistema                |
| `group:view`   | Ver grupos existentes y miembros       |
| `group:add`    | Crear nuevos grupos                    |
| `group:edit`   | Editar detalles de un grupo            |
| `group:delete` | Eliminar grupos                        |
| `group:manage` | Gestión total de grupos y sus miembros |

---

## Endpoints

| Método | Endpoint                      | Permiso Requerido             | Descripción             |
| ------ | ----------------------------- | ----------------------------- | ----------------------- |
| GET    | `/groups`                     | `group:view` o `superadmin`   | Listar todos los grupos |
| POST   | `/groups`                     | `group:add` o `superadmin`    | Crear un nuevo grupo    |
| GET    | `/groups/:id`                 | `group:view` o `superadmin`   | Obtener grupo por ID    |
| PUT    | `/groups/:id`                 | `group:edit` o `superadmin`   | Actualizar grupo        |
| DELETE | `/groups/:id`                 | `group:delete` o `superadmin` | Eliminar grupo          |
| POST   | `/groups/:id/members`         | `group:manage` o `superadmin` | Agregar miembro         |
| DELETE | `/groups/:id/members/:userId` | `group:manage` o `superadmin` | Remover miembro         |
| POST   | `/groups/:id/permissions`     | `group:manage` o `superadmin` | Asignar permisos        |

---

## Autenticación y Permisos

### Estructura del Token JWT

El token debe contener en el payload:

```json
{
  "sub": "uuid-del-usuario",
  "permisos_globales": ["uuid-permiso-1", "uuid-permiso-2"],
  "iat": 1234567890,
  "exp": 1234567890
}
```

### Validación de Permisos

1. El token JWT携带 los UUIDs de permisos en el campo `permisos_globales`
2. La `JwtStrategy` traduce los UUIDs a nombres consultando la tabla `permisos` de Supabase
3. El `PermissionsGuard` verifica que el usuario tenga el permiso requerido
4. Si no tiene permiso, retorna `403 Forbidden`

### Respuestas Estandarizadas

Todas las respuestas siguen este formato:

```json
{
  "statusCode": 200,
  "intOpCode": 0,
  "data": [...]
}
```

Respuesta de error:

```json
{
  "statusCode": 403,
  "message": "No tienes el permiso requerido: group:view",
  ...
}
```

---

## Configuración de Variables de Entorno

Crear archivo `.env` en la raíz del proyecto:

```env
# Supabase
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_KEY=tu-anon-key

# JWT
JWT_SECRET=tu-secret-key-para-jwt
JWT_EXPIRES_IN=24h

# Servidor
PORT=3000
```

---

## Estructura del Proyecto

```
src/
├── main.ts                          # Bootstrap de la aplicación
├── app.module.ts                    # Módulo principal
├── app.controller.ts                # Health check
│
├── supabase/                        # Cliente de Supabase
│   ├── supabase.service.ts
│   └── supabase.module.ts
│
├── auth/                            # Autenticación JWT
│   ├── jwt.strategy.ts             # Valida JWT y traduce permisos
│   ├── jwt-auth.guard.ts           # Guard de autenticación
│   ├── auth.module.ts
│   └── jwt.strategy.ts
│
├── common/
│   ├── decorators/
│   │   └── check-permissions.decorator.ts  # @CheckPermissions()
│   ├── guards/
│   │   └── permissions.guard.ts            # Verifica permisos
│   └── interceptors/
│       └── transform.interceptor.ts        # Estandariza respuestas
│
└── groups/                          # Módulo de grupos
    ├── groups.controller.ts        # Endpoints REST
    ├── groups.service.ts          # Lógica de negocio
    ├── groups.module.ts
    ├── dto/
    │   └── group.dto.ts           # DTOs con validaciones
    └── interfaces/
        └── group.interface.ts     # Interfaces TypeScript
```

---

## Ejemplos de Uso

### Crear un Grupo

**Request:**

```http
POST /groups
Authorization: Bearer <token_jwt>
Content-Type: application/json

{
  "nombre": "Desarrollo Backend",
  "descripcion": "Equipo de desarrollo backend"
}
```

**Response:**

```json
{
  "statusCode": 201,
  "intOpCode": 0,
  "data": {
    "id": "uuid-grupo",
    "nombre": "Desarrollo Backend",
    "descripcion": "Equipo de desarrollo backend",
    "creador_id": "uuid-usuario",
    "creado_en": "2024-01-01T00:00:00.000Z"
  }
}
```

### Agregar Miembro a Grupo

**Request:**

```http
POST /groups/uuid-grupo/members
Authorization: Bearer <token_jwt>
Content-Type: application/json

{
  "usuario_id": "uuid-usuario-a-agregar"
}
```

### Listar Grupos

**Request:**

```http
GET /groups
Authorization: Bearer <token_jwt>
```

---

## Integración con API Gateway Fastify

### Requisitos para API Gateway

Este microservicio está diseñado para ser consumido por un API Gateway basado en Fastify. La integración requiere:

### 1. Configuración de Rutas

El API Gateway debe tener rutas que reenvíen las peticiones a este microservicio:

```typescript
// Ejemplo en API Gateway Fastify
fastify.register(require('@fastify/proxy'), {
  prefix: '/groups-service',
  upstream: 'http://localhost:3000',
});
```

### 2. Headers Requeridos

El API Gateway debe propagar el header de autorización:

```typescript
// Configuración de CORS en este microservicio
app.enableCors({
  origin: '*', // Cambiar en producción al dominio del API Gateway
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  credentials: true,
});
```

### 3. Adaptación a Fastify (Opcional)

Si el API Gateway usa Fastify y necesitas mejor compatibilidad, cambiar el adaptador:

```typescript
// main.ts - Versión Fastify
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
```

### 4. Variables de Entorno para Producción

```env
# API Gateway communicates with this service
SUPABASE_URL=https://proyecto.supabase.co
SUPABASE_KEY=anon-key-produccion
JWT_SECRET=secret-produccion
PORT=3000
```

---

## Ejecutar el Proyecto

### Instalación de Dependencias

```bash
npm install
```

### Desarrollo

```bash
# Iniciar en modo desarrollo con watch
npm run start:dev

# Iniciar normalmente
npm run start
```

### Producción

```bash
# Compilar
npm run build

# Iniciar en producción
npm run start:prod
```

### Swagger

Para probar los endpoints:

1. Iniciar el servidor: `npm run start:dev`
2. Abrir: `http://localhost:3000/api`
3. Click en **Authorize** y agregar el token JWT
4. Probar los endpoints directamente

---

## Notas Importantes

1. **Sin Login:** Este microservicio NO incluye endpoint de login. Se espera que el token JWT sea proporcionado por otro microservicio de autenticación.

2. **Permisos por Grupo:** Los permisos `group:manage`, `group:edit`, `group:delete` solo permiten gestionar/editar/eliminar grupos creados por el usuario, a menos que tenga `superadmin`.

3. **Tablas Requeridas:** Asegúrate de tener las siguientes tablas en Supabase:
   - `usuarios` (con columna `permisos_globales` como array de UUIDs)
   - `permisos` (con columnas `id`, `nombre`, `descripcion`)
   - `grupos`
   - `grupo_miembros`
   - `grupo_usuario_permisos`

---

## Licencia

MIT

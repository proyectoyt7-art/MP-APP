# Mind Path App

Aplicación web en español para organizar pendientes, seguir metas y registrar finanzas. Incluye un asistente de texto y voz. Esta guía describe el estado del código. El esquema remoto de Supabase queda por verificar.

## Arquitectura

- [`app/`](app/) organiza las rutas y layouts con Next.js App Router. Sus páginas gestionan navegación, estado y operaciones de cada módulo. [`app/globals.css`](app/globals.css) concentra la paleta y estilos globales.
- [`components/`](components/) contiene vistas, formularios y calendarios por módulo, además del menú inferior y el modal de confirmación. Las capturas de diseño se conservan en [Imagenes diseño base](Imagenes%20dise%C3%B1o%20base/).
- [`lib/supabaseClient.js`](lib/supabaseClient.js) es el cliente que usan los flujos revisados. [`lib/agentHelpers.js`](lib/agentHelpers.js) reúne consultas y escrituras que comparten las páginas y el asistente. [`lib/storage.js`](lib/storage.js) gestiona las claves de preferencias del navegador.
- El modo activo guarda la cuenta y los datos en el navegador. Los clientes de Supabase se conservan para una integración posterior. La aplicación usa JavaScript, Next.js 16.2.0, React y React DOM 19.2.4, Supabase JS 2.99.3 y Lucide React 0.577.0 según el [archivo de bloqueo](package-lock.json).

## Módulos y estado

Inicio muestra Finanzas y Agenda. Las pantallas de Diario y Rutina se retiraron y sus rutas antiguas, `/diario` y `/rutina`, redirigen temporalmente a Inicio. Los datos y tablas de esos módulos se conservan.

| Módulo | Recorrido principal | Estado observado en el código |
| --- | --- | --- |
| [Acceso](app/%28auth%29/login/page.js) e [Inicio](app/inicio/page.js) | Registro, sesión, perfil, ajustes y acceso a los módulos | Cuenta local por navegador. Las contraseñas nuevas se almacenan como un hash con sal. La recuperación por correo requiere un servicio externo. |
| [Agenda](app/%28main%29/agenda/page.js) | Pendientes, calendario, metas y listas de compras | Guarda los cambios en el navegador. Los tipos de pendientes permiten definir un emoji y un color. En Listas, las referencias de cada categoría sirven para comparar el gasto. Reiniciar vacía la compra activa y conserva las categorías y productos preparados. |
| [Finanzas](app/%28main%29/finanzas/page.js) | Presupuesto mensual en CLP, historial del mes en curso agrupado por día, resumen anual, configuración y ahorros | El presupuesto incluye el excedente anterior y los ingresos marcados como recibidos. Las subcategorías con monto fijo se marcan al pagar. El historial registra confirmaciones y anulaciones del mes en curso. Los movimientos anteriores siguen disponibles para los cálculos del resumen anual. |
| [Asistente](app/%28main%29/agente-ia/page.js) | Chat para anotar pendientes, consultar tareas y registrar gastos | Usa reglas locales, dictado del navegador y los mismos datos que Agenda y Finanzas. |

## Datos y almacenamiento

Las cuentas locales conservan el formato anterior de sesión y los identificadores existentes. Agenda y Finanzas usan las claves `agenda_data` y `finanzas_data`, con un prefijo por usuario. El almacenamiento pertenece a la dirección exacta de la aplicación, incluido el puerto. Cambiar de navegador, dispositivo o puerto implica otro almacenamiento. Los datos locales no se sincronizan y conviene prever su exportación antes de migrar a Supabase. Las tablas y datos remotos se conservan.

Las anotaciones de Finanzas y Ahorros son independientes del mes. Si hay anotaciones mensuales anteriores de Finanzas, se recuperan al abrir la nueva sección y se conservan sus registros de origen. La información de subcategorías y las notas de cada ahorro se guardan junto con sus respectivos registros.

Finanzas guarda cada cambio sobre los datos más recientes y actualiza las ventanas abiertas del mismo navegador, cuenta y dirección. Cuando el navegador ofrece Web Locks, el guardado de Finanzas y del asistente se realiza de a uno entre ventanas. Después de actualizar la aplicación, recarga las ventanas antiguas para que también usen este guardado.

## Ejecución local

1. Usa Node.js 20.9 o posterior y npm. En PowerShell puedes usar `npm.cmd`.
2. Si la carpeta carece de dependencias instaladas, ejecuta `npm.cmd ci`.
3. Ejecuta `npm.cmd run dev -- --hostname 127.0.0.1 --port 3017 --webpack` y abre [Mind Path local](http://127.0.0.1:3017/). Mantén la misma dirección y puerto cuando quieras usar los mismos datos locales. El modo actual no necesita variables ni una cuenta de Supabase.
4. Si el navegador muestra el formulario de acceso, crea una cuenta local o usa una que ya exista en esa dirección.

## Pendientes y riesgos conocidos

- La cuenta local separa perfiles dentro de la aplicación. Quien pueda acceder al almacenamiento del navegador también puede acceder a esos datos.
- Quedan pendientes exportación e importación de respaldo, sincronización entre dispositivos y la futura integración de las pantallas con Supabase.
- El script de lint usa `next lint`, que la CLI instalada no ofrece.

Consulta [AGENTS.md](AGENTS.md) para las reglas permanentes de trabajo y autorización.

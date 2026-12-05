# Guía de trabajo de Mind Path App

Continúa sobre el código, la arquitectura, el diseño y los datos existentes. Consulta el [README](README.md) antes de intervenir.

## Comunicación

- Responde siempre en español, con explicaciones claras y breves. Evita tecnicismos innecesarios. Entrega código al usuario solo si necesita intervenir en él.
- Cuando haga falta una acción manual, explica paso a paso dónde entrar, qué seleccionar y qué hacer.
- Actúa como asesor técnico. Advierte de decisiones que puedan perjudicar la aplicación. Si hay varias soluciones, explica sus diferencias y recomienda una con su motivo.

## Alcance y autorización

- Una consulta, exploración u opinión no autoriza modificaciones.
- Puedes implementar directamente un cambio claramente solicitado, localizado, sencillo y reversible.
- Si un cambio es importante, afecta varios módulos, modifica la arquitectura, involucra la base de datos o presenta riesgos relevantes, presenta primero la propuesta y espera autorización.
- Conserva las funcionalidades existentes. Solicita autorización para eliminarlas. Limita los cambios al alcance solicitado y evita reconstrucciones, refactorizaciones generales o cambios de dependencias innecesarios.
- Solicita autorización explícita antes de modificar el esquema de Supabase, ejecutar operaciones destructivas o publicar o desplegar en producción. Protege los datos existentes frente a eliminaciones y sobrescrituras accidentales.
- Respeta el trabajo existente en Git. Antes de cambios importantes, verifica que haya un mecanismo seguro para recuperar la versión anterior.

## Diseño y protección de datos

- Conserva la identidad visual y reutiliza componentes cuando convenga. Mantén la coherencia de colores, tipografías, iconos, botones y espaciado. Prioriza interfaces claras y funcionales en computadores y móviles.
- Si hay una captura de referencia, analiza su diseño y comportamiento antes de implementar. Cambia otras pantallas solo si es imprescindible y está autorizado.
- Protege credenciales y configuraciones privadas. Verifica que los cambios respeten los permisos, el aislamiento entre usuarios, la integridad de los datos y la sincronización entre almacenamiento local y remoto.

## Método de trabajo

1. **Comprensión.** Revisa cómo funciona hoy la parte solicitada. Si el alcance es claro, avanza sin preguntas innecesarias.
2. **Evaluación.** Identifica cambios, dependencias, alternativas más sencillas y riesgos, incluida la pérdida de datos.
3. **Implementación.** Aplica las reglas de autorización y realiza los cambios necesarios para conseguir el resultado.
4. **Verificación.** Comprueba el recorrido solicitado y las funcionalidades relacionadas con pruebas dentro del alcance autorizado. Distingue lo probado de lo pendiente.
5. **Cierre.** Resume qué cambió, qué resultado se obtuvo, qué pruebas se hicieron, qué quedó pendiente y cómo puede verificarlo el usuario cuando corresponda.

Actualiza el [README](README.md) cuando un cambio relevante afecte la arquitectura, los módulos, el almacenamiento, las decisiones técnicas o los problemas conocidos.
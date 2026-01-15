#!/usr/bin/env node

/**
 * 🔍 ДИАГНОСТИЧЕСКИЙ СКРИПТ
 * Проверка проблемы сворачивания контейнера при клике на div.p-3
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔍 ДИАГНОСТИКА ПРОБЛЕМЫ СВОРАЧИВАНИЯ КОНТЕЙНЕРА');
console.log('═══════════════════════════════════════════════\n');

const filePath = path.join(__dirname, 'src/components/products/ServiceContainerCard.tsx');
const content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

console.log('📋 Анализируем файл:', filePath);
console.log('📊 Всего строк:', lines.length);
console.log('\n');

// Находим все обработчики onClick
const clickHandlers = [];
lines.forEach((line, index) => {
  if (line.includes('onClick')) {
    clickHandlers.push({
      line: index + 1,
      code: line.trim(),
      hasStopPropagation: line.includes('stopPropagation')
    });
  }
});

console.log(`✅ Найдено обработчиков onClick: ${clickHandlers.length}\n`);

// Находим проблемные div.p-3
const problemDivs = [];
lines.forEach((line, index) => {
  if (line.includes('className') && line.includes('p-3') && line.includes('rounded-lg')) {
    const nextLines = lines.slice(index, Math.min(index + 20, lines.length)).join('\n');
    const hasOnClick = nextLines.includes('onClick');
    
    problemDivs.push({
      line: index + 1,
      code: line.trim(),
      hasOnClick,
      context: lines.slice(Math.max(0, index - 2), Math.min(index + 10, lines.length))
    });
  }
});

console.log('🎯 АНАЛИЗ div.p-3.rounded-lg:');
console.log(`   Найдено элементов: ${problemDivs.length}\n`);

problemDivs.forEach((div, idx) => {
  console.log(`   [${idx + 1}] Строка ${div.line}:`);
  console.log(`       ├─ Есть onClick: ${div.hasOnClick ? '✅ ДА' : '❌ НЕТ'}`);
  console.log(`       └─ Код: ${div.code.substring(0, 80)}...`);
  console.log('');
});

// Проверяем структуру обработки событий
console.log('\n📊 СТРУКТУРА ОБРАБОТЧИКОВ СОБЫТИЙ:\n');

const stopPropagationCount = clickHandlers.filter(h => h.hasStopPropagation).length;
const normalClickCount = clickHandlers.length - stopPropagationCount;

console.log(`   ├─ С stopPropagation: ${stopPropagationCount}`);
console.log(`   └─ Обычные onClick: ${normalClickCount}`);

// Ищем toggleContainer
const toggleContainerCalls = [];
lines.forEach((line, index) => {
  if (line.includes('toggleContainer')) {
    toggleContainerCalls.push({
      line: index + 1,
      code: line.trim()
    });
  }
});

console.log(`\n🔄 ВЫЗОВЫ toggleContainer: ${toggleContainerCalls.length}`);
toggleContainerCalls.forEach((call, idx) => {
  console.log(`   [${idx + 1}] Строка ${call.line}: ${call.code.substring(0, 60)}...`);
});

// ДИАГНОЗ
console.log('\n');
console.log('🏥 ДИАГНОЗ:');
console.log('═══════════════════════════════════════════════\n');

// Проверяем каждый div.p-3
problemDivs.forEach((div, idx) => {
  const contextStr = div.context.join('\n');
  
  console.log(`\n📍 Элемент #${idx + 1} (строка ${div.line}):\n`);
  
  // Проверка 1: Есть ли onClick на самом div
  if (!div.hasOnClick) {
    console.log('   ✅ НЕТ собственного onClick - хорошо');
  } else {
    console.log('   ⚠️  ЕСТЬ собственный onClick - может конфликтовать');
  }
  
  // Проверка 2: Есть ли stopPropagation в дочерних элементах
  const childStopProp = div.context.filter(l => 
    l.includes('onClick') && 
    l.includes('stopPropagation') &&
    l.includes('e.stopPropagation')
  );
  
  if (childStopProp.length > 0) {
    console.log(`   ℹ️  Дочерних stopPropagation: ${childStopProp.length}`);
  }
  
  // Проверка 3: Есть ли родительский toggleContainer выше
  const parentContext = lines.slice(Math.max(0, div.line - 30), div.line).join('\n');
  const hasParentToggle = parentContext.includes('toggleContainer');
  
  if (hasParentToggle) {
    console.log('   ⚠️  ПРОБЛЕМА: Родитель имеет toggleContainer - клик может всплывать!');
  }
  
  // Проверка 4: Checkbox внутри
  const hasCheckbox = contextStr.includes('Checkbox');
  if (hasCheckbox) {
    console.log('   ℹ️  Содержит Checkbox');
    
    // Проверяем обертку checkbox
    const checkboxWrapper = div.context.find(l => 
      l.includes('Checkbox') && 
      l.includes('onClick') && 
      l.includes('stopPropagation')
    );
    
    if (checkboxWrapper) {
      console.log('   ✅ Checkbox обернут в stopPropagation');
    }
  }
});

console.log('\n\n🎯 РЕКОМЕНДАЦИИ:');
console.log('═══════════════════════════════════════════════\n');

console.log('1. ❌ УБРАТЬ все onClick на div.p-3');
console.log('   Причина: События всплывают к родительскому toggleContainer\n');

console.log('2. ✅ ОСТАВИТЬ stopPropagation на интерактивных элементах:');
console.log('   - Checkbox и label');
console.log('   - Кнопки +/-');
console.log('   - Кнопки редактирования\n');

console.log('3. ⚠️  НЕ ДОБАВЛЯТЬ onClick на внешний контейнер опции');
console.log('   Причина: Блокирует естественное всплытие к Checkbox\n');

console.log('\n💡 РЕШЕНИЕ:');
console.log('═══════════════════════════════════════════════\n');
console.log('Удалить ВСЕ обработчики onClick с div.p-3.rounded-lg');
console.log('Оставить только stopPropagation на кнопках и label\n');

// Создаем список изменений
console.log('📝 ИЗМЕНЕНИЯ ДЛЯ ПРИМЕНЕНИЯ:\n');

const changes = [];
problemDivs.forEach((div, idx) => {
  const contextStr = div.context.join('\n');
  if (contextStr.includes('onClick={(e)')) {
    changes.push({
      line: div.line,
      action: 'REMOVE',
      description: 'Удалить onClick с div.p-3'
    });
  }
});

if (changes.length === 0) {
  console.log('✅ Проблемных onClick на div.p-3 НЕ НАЙДЕНО!\n');
  console.log('🔍 Проверим другие возможные причины...\n');
  
  // Ищем другие проблемы
  lines.forEach((line, index) => {
    if (line.includes('div') && 
        line.includes('onClick') && 
        (index > 120 && index < 320) &&
        !line.includes('Button')) {
      console.log(`   ⚠️  Строка ${index + 1}: ${line.trim()}`);
    }
  });
} else {
  console.log(`Найдено проблемных мест: ${changes.length}\n`);
  changes.forEach(ch => {
    console.log(`   Строка ${ch.line}: ${ch.action} - ${ch.description}`);
  });
}

console.log('\n═══════════════════════════════════════════════');
console.log('✅ Диагностика завершена!\n');

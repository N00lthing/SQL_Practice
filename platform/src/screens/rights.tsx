import { Page } from '../app/nav'
import { Block, Card } from '../ui/ui'
import { Out } from './common'

/** Ті самі пояснення, що й у tools/licenses/00-about.txt: зміни вносимо в обидва. */
export const RightsScreen = () => (
  <Page title="Права й приватність" crumb={{ href: '#/dani', text: 'Налаштування і дані' }}>
    <div class="review">
      <div class="review-side">
        <Card hot>
          <h2 class="block-title">Твої дані лишаються в цьому браузері</h2>
          <p class="ink">Прогрес, код і додані файли платформа нікуди не надсилає. Реєстрації, реклами, лічильників і cookies немає.</p>
          <p>Сайт розміщено на GitHub Pages. GitHub записує IP-адреси відвідувачів для безпеки. Посилання на відео відкривають YouTube, там діють його правила.</p>
          <div><Out href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">Політика приватності GitHub</Out></div>
        </Card>
        <Block title="Автор курсу й приклади">
          <p>Порядок тем SQL і Python іде за відеокурсами Data with Baraa. Самих відео тут немає, лише посилання на YouTube.</p>
          <p>Частину прикладів SQL і конспекту взято або перероблено з відкритого репозиторію курсу. © 2025 Baraa Khatib Salkini, ліцензія MIT.</p>
          <div><Out href="https://github.com/DataWithBaraa/sql-ultimate-course">Репозиторій курсу</Out></div>
        </Block>
        <Block title="Програми й ліцензії">
          <p>SQL виконує PostgreSQL через PGlite, Python працює через Pyodide. Тексти всіх ліцензій зібрано в одному файлі.</p>
          <div><Out href="licenses.txt">Відкрити ліцензії</Out></div>
        </Block>
        <Block title="Незалежний проєкт"><p>Це особистий некомерційний проєкт для навчання. Він не пов’язаний із Data with Baraa, Microsoft, PostgreSQL, Python, GitHub чи YouTube. Назви й знаки належать їхнім власникам.</p></Block>
      </div>
      <div class="review-side">
        <Block title="Без гарантій"><p>Матеріали підготовлено з допомогою ШІ, у них можуть бути помилки. Перевір код, перш ніж запускати його на робочих даних.</p></Block>
        <Block title="© 2026–2027 N00lthing"><p>Усі права на власний код і тексти платформи застережено. Чужі матеріали мають власні ліцензії.</p></Block>
        <Block title="Це твій матеріал?">
          <p>Якщо щось порушує твої права, напиши. Матеріал виправимо або приберемо. Звернення на GitHub бачать усі.</p>
          <div><Out href="https://github.com/n00lthing/SQL_Practice/issues">Написати на GitHub</Out></div>
        </Block>
      </div>
    </div>
  </Page>
)

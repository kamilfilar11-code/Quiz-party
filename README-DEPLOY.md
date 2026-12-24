# QUIZ PARTY PLUS — publikacja w internecie

## Publikacja na Render

1. Utwórz repozytorium na GitHub i wgraj do niego zawartość tego folderu.
2. Zaloguj się do Render i wybierz **New → Blueprint** (albo **New → Web Service**).
3. Połącz repozytorium GitHub.
4. Render wykryje `render.yaml`. Zatwierdź utworzenie usługi.
5. Po zakończeniu wdrożenia otwórz przydzielony adres `https://...onrender.com`.

## Jak grać po publikacji

- Na telewizorze/komputerze otwórz adres strony i wybierz „Utwórz pokój na TV”.
- Każdy gracz otwiera ten sam adres z dopiskiem `/?player=1`.
- Gracze wpisują kod pokoju wyświetlony na telewizorze.

## Ważne

Aplikacja używa WebSocketów do komunikacji na żywo. Hosting musi obsługiwać Node.js i WebSockety. Darmowe usługi mogą usypiać aplikację po okresie bezczynności, więc pierwsze uruchomienie może chwilę potrwać.

Nie wpisuj haseł ani tokenów do plików projektu. Konto hostingowe i repozytorium powinny pozostać pod kontrolą właściciela.

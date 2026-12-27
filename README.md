# mdWriter
mdWriter is a Markdown (`.md`) editor for Windows. You see formatted text as you type: headings, lists, tables, quotes and images. One click switches to plain `.md` text and back.

# mdWriter

![mdWriter](https://raw.githubusercontent.com/ghostcat74-glitch/mdWriter/refs/heads/main/projekt/interfejs.png)


[Polski](#polski) | [English](#english)

## Polski

### Czym jest mdWriter

mdWriter to edytor plików Markdown (`.md`) dla systemu Windows. Podczas pisania od razu widać sformatowany tekst: nagłówki, listy, tabele, cytaty i obrazy. Jednym kliknięciem można przejść do zwykłego tekstu `.md` i wrócić.

- Belka nad tekstem wstawia typowe elementy Markdown.
- Segregator po lewej stronie porządkuje pliki w kategoriach i podkategoriach (do 3 poziomów w głąb).
- Gotowy dokument można wyeksportować do HTML lub PDF.
- Program ma tryb jasny i ciemny.
- Interfejs jest po polsku i po angielsku. Język zmienisz przyciskiem **PL** / **EN** obok nazwy programu.

### Jak program zapisuje pliki

**Twoje dokumenty** to zwykłe pliki `.md` w kodowaniu UTF-8. Leżą tam, gdzie je zapiszesz, i otworzysz je także w innych programach.

- **Zapisz** (Ctrl+S) zapisuje zmiany w tym samym pliku. Przy nowym dokumencie program zapyta o miejsce i nazwę.
- **Zapisz jako** (Ctrl+Shift+S) zapisuje dokument w wybranym miejscu lub pod inną nazwą.
- Jeśli inny program zmienił plik w międzyczasie, mdWriter zapyta, zanim go nadpisze.

**Kategorie** istnieją tylko w programie. Przeniesienie pliku do innej kategorii nie zmienia jego miejsca na dysku. **Usuń plik** usuwa go tylko z segregatora, a plik na dysku zostaje.

**Niezapisane zmiany** program przechowuje jako szkic i przywraca po ponownym uruchomieniu. Taki plik ma w segregatorze kropkę. Szkic nie trafia do pliku `.md`, dopóki nie użyjesz **Zapisz**.

Segregator, szkice i ustawienia są w pliku:

```text
%APPDATA%\com.mdwriter.desktop\library.json
```

Aby zrobić pełną kopię zapasową, skopiuj swoje pliki `.md` oraz ten plik.

### Instalacja

Potrzebny jest 64-bitowy Windows 10 lub 11.

1. Uruchom `mdWriter_0.3.0_x64-setup.exe`.
2. Jeśli Windows pokaże ostrzeżenie o nieznanym wydawcy, wybierz **Więcej informacji**, a potem **Uruchom mimo to**. Pojawia się ono, bo instalator nie ma podpisu cyfrowego.
3. Wybierz język: **Polski** lub **English**. W tym samym języku uruchomi się program.
4. Postępuj zgodnie z instrukcjami na ekranie.
5. Uruchom mdWriter z menu Start.

Program instaluje się tylko dla bieżącego użytkownika. Korzysta ze składnika Microsoft Edge WebView2, który jest częścią Windows 11. Jeśli go brakuje, instalator pobierze go z internetu.

### Odinstalowanie

Otwórz **Ustawienia > Aplikacje > Zainstalowane aplikacje**, znajdź mdWriter i wybierz **Odinstaluj**. Twoje pliki `.md` zostaną na dysku.

Jeśli podczas odinstalowania zaznaczysz **Usuń też dane aplikacji**, znikną również segregator i niezapisane szkice.

---

## English

### What mdWriter is

mdWriter is a Markdown (`.md`) editor for Windows. You see formatted text as you type: headings, lists, tables, quotes and images. One click switches to plain `.md` text and back.

- The toolbar above the text inserts common Markdown elements.
- The binder on the left organises files into categories and subcategories (up to 3 levels deep).
- Finished documents can be exported to HTML or PDF.
- The app has a light and a dark mode.
- The interface is available in English and Polish. To change the language, use the **EN** / **PL** button next to the app name.

### How the app saves files

**Your documents** are ordinary `.md` files in UTF-8 encoding. They stay wherever you save them, and you can open them in other programs too.

- **Save** (Ctrl+S) saves changes to the same file. For a new document, the app asks for a location and a name.
- **Save as** (Ctrl+Shift+S) saves the document in another location or under another name.
- If another program has changed the file in the meantime, mdWriter asks before overwriting it.

**Categories** exist only inside the app. Moving a file to another category does not change its location on disk. **Remove file** removes it only from the binder, and the file stays on disk.

**Unsaved changes** are kept as a draft and restored the next time you start the app. Such a file is marked with a dot in the binder. The draft is not written to the `.md` file until you use **Save**.

The binder, drafts and settings are stored in:

```text
%APPDATA%\com.mdwriter.desktop\library.json
```

To make a full backup, copy your `.md` files and this file.

### Installation

You need 64-bit Windows 10 or 11.

1. Run `mdWriter_0.3.0_x64-setup.exe`.
2. If Windows warns about an unknown publisher, choose **More info**, then **Run anyway**. The warning appears because the installer is not digitally signed.
3. Choose a language: **English** or **Polski**. The app will start in the same language.
4. Follow the on-screen instructions.
5. Start mdWriter from the Start menu.

The app is installed for the current user only. It uses the Microsoft Edge WebView2 component, which is part of Windows 11. If it is missing, the installer downloads it from the internet.

### Uninstalling

Open **Settings > Apps > Installed apps**, find mdWriter and choose **Uninstall**. Your `.md` files stay on disk.

If you tick **Delete the application data** while uninstalling, the binder and any unsaved drafts are deleted as well.

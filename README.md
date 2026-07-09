# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```



# 🛡️ Intrusion Detection System (IDS)

A Machine Learning-powered Intrusion Detection System that analyzes network traffic and classifies it as **Normal** or **Malicious**. The application provides an intuitive web interface for predicting network attacks using a trained ML model.

## 🚀 Live Demo

🔗 https://ids-project-flame.vercel.app

## ✨ Features

- Detects malicious network traffic using Machine Learning
- User-friendly web interface
- Real-time prediction results
- Fast and responsive design
- Interactive prediction dashboard

## 🛠️ Tech Stack

### Frontend
- React.js
- TypeScript
- Vite
- HTML
- CSS

### Machine Learning
- Python
- Scikit-learn
- Pandas
- NumPy

## 📌 How It Works

1. User enters the required network traffic parameters.
2. The input is processed and sent to the prediction model.
3. The trained Machine Learning model analyzes the input.
4. The application displays whether the traffic is **Normal** or **Malicious**.

## 📂 Project Structure

```
IDS-project/
│── src/
│── public/
│── functions/
│── README.md
│── package.json
```

## 📈 Future Enhancements

- Support multiple ML models
- Network traffic visualization dashboard
- Attack category prediction
- Real-time packet monitoring
- User authentication
- Cloud deployment

## 👩‍💻 Author

**Sharanya Udayakumar**

GitHub: https://github.com/sharanyaudayakumar7-ai

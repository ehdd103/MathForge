import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.js';
import './styles.css';
import './exam.css';
import 'katex/dist/katex.min.css';

const root=document.getElementById('root');
if(!root)throw new Error('앱 시작 요소를 찾을 수 없습니다.');
createRoot(root).render(<React.StrictMode><App /></React.StrictMode>);

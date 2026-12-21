// ძველი ბრაუზერისთვის ნაკლული ფუნქციები ყველაფერზე ადრე, რომ დანარჩენმა კოდმა ისინი იპოვოს.
import './polyfills'
import React from 'react'
import ReactDOM from 'react-dom/client'
// საბაზო სტილები ყველაზე ადრე, რომ გვერდების სტილმა გადაფაროს.
import './styles/base.scss'
import App from './App.jsx'
// import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

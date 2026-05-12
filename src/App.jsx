import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { DataProvider } from './context/DataContext';
import SalesPulsePage from './pages/SalesPulsePage';
import './index.css';

function App() {
  return (
    <Router basename={import.meta.env.BASE_URL}>
      <DataProvider>
        <Routes>
          <Route path="/" element={<SalesPulsePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </DataProvider>
    </Router>
  );
}

export default App;

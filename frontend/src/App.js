import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import RisoStudio from "@/pages/RisoStudio";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RisoStudio />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            border: "2px solid #111111",
            borderRadius: 0,
            fontFamily: "IBM Plex Mono, monospace",
            background: "#F4F1EA",
            color: "#111111",
          },
        }}
      />
    </div>
  );
}

export default App;

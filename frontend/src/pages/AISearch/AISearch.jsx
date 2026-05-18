import React from 'react'
import Navbar from '../../components/Navbar/Navbar'
import SmartSearch from '../../components/SmartSearch/SmartSearch'
import Footer from '../../components/Footer/Footer'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const AISearch = () => {
  return (
    <div className="pt-20 bg-[#0b0b13] min-h-screen">
      <ToastContainer position="top-right" theme="dark" />
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <SmartSearch />
      </div>
      <Footer />
    </div>
  )
}

export default AISearch;

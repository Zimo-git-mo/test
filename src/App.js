import React, { useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Keyboard, Pagination, FullScreen } from 'swiper/modules';
import { AppBar, IconButton, Box, Toolbar, Typography } from '@mui/material';
import { FullscreenRounded, FullscreenExitRounded } from '@mui/icons-material';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import './App.css';

// Import all slides
const slides = Array.from({ length: 16 }, (_, i) => {
  const num = String(i).padStart(2, '0');
  return `【清图数据】企业AI助理解决方案_${num}.png`;
});

function App() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            企业AI助理解决方案
          </Typography>
          <IconButton color="inherit" onClick={toggleFullScreen}>
            {isFullscreen ? <FullscreenExitRounded /> : <FullscreenRounded />}
          </IconButton>
        </Toolbar>
      </AppBar>
      
      <Box sx={{ flex: 1, position: 'relative' }}>
        <Swiper
          modules={[Navigation, Keyboard, Pagination, FullScreen]}
          spaceBetween={0}
          slidesPerView={1}
          navigation
          pagination={{ clickable: true }}
          keyboard={{ enabled: true }}
          style={{ height: '100%' }}
        >
          {slides.map((slide, index) => (
            <SwiperSlide key={index}>
              <div className="slide-container">
                <img src={slide} alt={`Slide ${index + 1}`} />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </Box>
    </Box>
  );
}

export default App; 
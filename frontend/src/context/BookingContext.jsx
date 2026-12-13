import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { getPrice } from '../utils/pricingLogic';
import { useCatalog } from './CatalogContext';

const BookingContext = createContext();

export const useBooking = () => useContext(BookingContext);

export const BookingProvider = ({ children }) => {
  const catalog = useCatalog();
  const catalogRef = useRef(catalog);
  catalogRef.current = catalog;

  const chargeFor = (category, service) => {
    const live = catalogRef.current.price(service, category);
    if (live > 0) return live;
    return getPrice(category, service);
  };

  const [bookingState, setBookingState] = useState({
    bookingId: null,
    name: '',
    mobile: '',
    city: '',
    carBrand: null,
    carModel: null,
    service: null,
    date: '',
    timeSlot: '',
    address: '',
    providesWaterElectricity: false,
    discount: 0,
    servicePrice: 0,
    finalPrice: 0,
    currentStep: 1,
    isModalOpen: false,
  });

  const updateBooking = (key, value) => {
    setBookingState(prev => {
      const newState = { ...prev, [key]: value };

      if (key === 'carModel' || key === 'service' || key === 'providesWaterElectricity') {
        const category = newState.carModel?.category;
        const service = newState.service;
        const basePrice = service ? chargeFor(category, service) : 0;
        newState.servicePrice = basePrice;
        const discount = newState.providesWaterElectricity ? 100 : 0;
        newState.discount = discount;
        newState.finalPrice = Math.max(0, basePrice - discount);
      }
      return newState;
    });
  };

  const nextStep = () => setBookingState(prev => ({ ...prev, currentStep: prev.currentStep + 1 }));
  const prevStep = () => setBookingState(prev => ({ ...prev, currentStep: prev.currentStep - 1 }));
  const setStep = (step) => setBookingState(prev => ({ ...prev, currentStep: step }));
  
  const openModal = (carArg = null, service = null, specificStep = null) => {
    setBookingState(prev => {
      const car = (carArg && carArg.category) ? carArg : null;

      // Determine target step based on pre-selections
      let targetStep = 2; // Default after mobile is City
      if (typeof specificStep === 'number') {
        targetStep = specificStep;
      } else {
        if (car && service) targetStep = 6;
        else if (car) targetStep = 5;
      }

      // If they haven't submitted a mobile number yet, force Step 1
      const step = prev.bookingId ? targetStep : 1;

      const newState = { ...prev, isModalOpen: true, currentStep: step };

      if (car) {
        newState.carModel = car;
        newState.carBrand = car.name.split(' ')[0];
      }
      if (service) {
        newState.service = service;
        const basePrice = chargeFor(car?.category, service);
        newState.servicePrice = basePrice;
        const discount = newState.providesWaterElectricity ? 100 : 0;
        newState.discount = discount;
        newState.finalPrice = Math.max(0, basePrice - discount);
      }
      
      // Auto-fill city if empty
      if (!newState.city) {
        newState.city = 'Lucknow';
      }
      
      return newState;
    });
  };
  
  useEffect(() => {
    if (!catalog.ready) return;
    setBookingState((prev) => {
      if (!prev.service) return prev;
      const basePrice = catalog.price(prev.service, prev.carModel?.category) || getPrice(prev.carModel?.category, prev.service);
      const discount = prev.providesWaterElectricity ? 100 : 0;
      if (prev.servicePrice === basePrice && prev.finalPrice === Math.max(0, basePrice - discount)) return prev;
      return {
        ...prev,
        servicePrice: basePrice,
        discount,
        finalPrice: Math.max(0, basePrice - discount),
      };
    });
  }, [catalog]);

  const closeModal = () => setBookingState(prev => ({ ...prev, isModalOpen: false }));

  const resetBooking = () => {
    setBookingState({
      bookingId: null,
      name: '',
      mobile: '',
      city: '',
      address: '',
      carBrand: null,
      carModel: null,
      service: null,
      date: '',
      timeSlot: '',
      providesWaterElectricity: false,
      discount: 0,
      servicePrice: 0,
      finalPrice: 0,
      currentStep: 1,
      isModalOpen: false,
    });
  };

  return (
    <BookingContext.Provider value={{
      bookingState,
      updateBooking,
      nextStep,
      prevStep,
      setStep,
      openModal,
      closeModal,
      resetBooking
    }}>
      {children}
    </BookingContext.Provider>
  );
};

import { Lead, VisitStatus } from "../types";

export const initialMockLeads: Lead[] = [
  // 06/2026 - Lojas AutoGlow
  {
    id: "06-2026_AutoGlow_1",
    storeName: "AutoGlow",
    name: "Carlos Eduardo da Silva",
    link: "https://concessionaria.autoglow.com.br/crm/lead/carlos-silva",
    eventNo: "EV-1024",
    date: "2026-06-05", // 1 day before current local time 2026-06-04? Or 2026-06-05 (tomorrow!)
    status: VisitStatus.AGENDADA,
    sheetName: "06/2026",
    rowIndex: 2, // 0-indexed row (row 3 in spreadsheet, where row 1 = Store Title, row 2 = Header)
    colIndex: 0 // Col A
  },
  {
    id: "06-2026_AutoGlow_2",
    storeName: "AutoGlow",
    name: "Mariana Costa Oliveira",
    link: "https://concessionaria.autoglow.com.br/crm/lead/mariana-oliveira",
    eventNo: "EV-1025",
    date: "2026-06-07", // 3 days after today (2026-06-04)
    status: VisitStatus.PENDENTE,
    sheetName: "06/2026",
    rowIndex: 3,
    colIndex: 0
  },
  {
    id: "06-2026_AutoGlow_3",
    storeName: "AutoGlow",
    name: "Roberto Mendes Abreu",
    // No link
    eventNo: "EV-1029",
    date: "2026-06-11", // 7 days after today (2026-06-04)
    status: VisitStatus.AGENDADA,
    sheetName: "06/2026",
    rowIndex: 4,
    colIndex: 0
  },
  {
    id: "06-2026_AutoGlow_4",
    storeName: "AutoGlow",
    name: "Amanda Souza Ferreira",
    link: "https://concessionaria.autoglow.com.br/crm/lead/amanda-souza",
    eventNo: "EV-1033",
    date: "2026-06-04", // Today!
    status: VisitStatus.AGENDADA,
    sheetName: "06/2026",
    rowIndex: 5,
    colIndex: 0
  },
  {
    id: "06-2026_AutoGlow_5",
    storeName: "AutoGlow",
    name: "Julio Cesar Santos",
    eventNo: "EV-1038",
    date: "2026-06-02", // Past
    status: VisitStatus.REALIZADA,
    sheetName: "06/2026",
    rowIndex: 6,
    colIndex: 0
  },

  // 06/2026 - Premium Motors (starts at col Index 4 - Col E)
  {
    id: "06-2026_PremiumMotors_1",
    storeName: "Premium Motors",
    name: "Ana Beatris de Souza",
    link: "https://concessionaria.premiummotors.com.br/crm/lead/ana-beatris",
    eventNo: "EV-5021",
    date: "2026-06-05", // Tomorrow
    status: VisitStatus.AGENDADA,
    sheetName: "06/2026",
    rowIndex: 2,
    colIndex: 4
  },
  {
    id: "06-2026_PremiumMotors_2",
    storeName: "Premium Motors",
    name: "Felipe Guedes Lima",
    // No link
    eventNo: "EV-5022",
    date: "2026-06-15", // In future
    status: VisitStatus.PENDENTE,
    sheetName: "06/2026",
    rowIndex: 3,
    colIndex: 4
  },
  {
    id: "06-2026_PremiumMotors_3",
    storeName: "Premium Motors",
    name: "Beatriz Nogueira Ramos",
    link: "https://concessionaria.premiummotors.com.br/crm/lead/beatriz-ramos",
    eventNo: "EV-5028",
    date: "2026-06-04", // Today
    status: VisitStatus.PENDENTE,
    sheetName: "06/2026",
    rowIndex: 4,
    colIndex: 4
  },
  {
    id: "06-2026_PremiumMotors_4",
    storeName: "Premium Motors",
    name: "Gabriel Alencar Paz",
    link: "https://concessionaria.premiummotors.com.br/crm/lead/gabriel-alencar",
    eventNo: "EV-5030",
    date: "2026-05-28", // Past Month
    status: VisitStatus.REALIZADA,
    sheetName: "06/2026",
    rowIndex: 5,
    colIndex: 4
  },

  // 06/2026 - Vortax Concessionária (starts at col Index 8 - Col I)
  {
    id: "06-2026_Vortax_1",
    storeName: "Vortax Concessionária",
    name: "Rodrigo Toledo Barbosa",
    link: "https://concessionaria.vortax.com.br/crm/lead/rodrigo-toledo",
    eventNo: "EV-9912",
    date: "2026-06-07", // 3 days after today
    status: VisitStatus.AGENDADA,
    sheetName: "06/2026",
    rowIndex: 2,
    colIndex: 8
  },
  {
    id: "06-2026_Vortax_2",
    storeName: "Vortax Concessionária",
    name: "Clara Mendes Peixoto",
    eventNo: "EV-9915",
    date: "2026-06-04", // Today
    status: VisitStatus.PENDENTE,
    sheetName: "06/2026",
    rowIndex: 3,
    colIndex: 8
  },
  {
    id: "06-2026_Vortax_3",
    storeName: "Vortax Concessionária",
    name: "Lucas Rocha Vieira",
    link: "https://concessionaria.vortax.com.br/crm/lead/lucas-rocha",
    eventNo: "EV-9920",
    date: "2026-06-11", // 7 days after today
    status: VisitStatus.PENDENTE,
    sheetName: "06/2026",
    rowIndex: 4,
    colIndex: 8
  },

  // 07/2026 - AutoGlow
  {
    id: "07-2026_AutoGlow_1",
    storeName: "AutoGlow",
    name: "Daniela Pinheiro Lima",
    link: "https://concessionaria.autoglow.com.br/crm/lead/daniela-pinheiro",
    eventNo: "EV-2041",
    date: "2026-07-02",
    status: VisitStatus.PENDENTE,
    sheetName: "07/2026",
    rowIndex: 2,
    colIndex: 0
  },
  {
    id: "07-2026_AutoGlow_2",
    storeName: "AutoGlow",
    name: "Leonardo Azevedo",
    eventNo: "EV-2045",
    date: "2026-07-10",
    status: VisitStatus.AGENDADA,
    sheetName: "07/2026",
    rowIndex: 3,
    colIndex: 0
  },

  // 07/2026 - Premium Motors
  {
    id: "07-2026_PremiumMotors_1",
    storeName: "Premium Motors",
    name: "Marcos Vinicius Santos",
    link: "https://concessionaria.premiummotors.com.br/crm/lead/marcos-santos",
    eventNo: "EV-6211",
    date: "2026-07-05",
    status: VisitStatus.AGENDADA,
    sheetName: "07/2026",
    rowIndex: 2,
    colIndex: 4
  },
  {
    id: "07-2026_PremiumMotors_2",
    storeName: "Premium Motors",
    name: "Karina Alves Flores",
    eventNo: "EV-6215",
    date: "2026-07-12",
    status: VisitStatus.PENDENTE,
    sheetName: "07/2026",
    rowIndex: 3,
    colIndex: 4
  },

  // 07/2026 - Vortax Concessionária
  {
    id: "07-2026_Vortax_1",
    storeName: "Vortax Concessionária",
    name: "Samuel Garcia Rosa",
    link: "https://concessionaria.vortax.com.br/crm/lead/samuel-garcia",
    eventNo: "EV-9951",
    date: "2026-07-04",
    status: VisitStatus.AGENDADA,
    sheetName: "07/2026",
    rowIndex: 2,
    colIndex: 8
  },

  // 08/2026 - AutoGlow
  {
    id: "08-2026_AutoGlow_1",
    storeName: "AutoGlow",
    name: "Tatiana Albuquerque",
    link: "https://concessionaria.autoglow.com.br/crm/lead/tatiana-albuquerque",
    eventNo: "EV-3011",
    date: "2026-08-01",
    status: VisitStatus.PENDENTE,
    sheetName: "08/2026",
    rowIndex: 2,
    colIndex: 0
  },
  // 08/2026 - Premium Motors
  {
    id: "08-2026_PremiumMotors_1",
    storeName: "Premium Motors",
    name: "Victor Hugo Cardoso",
    link: "https://concessionaria.premiummotors.com.br/crm/lead/victor-cardoso",
    eventNo: "EV-7102",
    date: "2026-08-06",
    status: VisitStatus.AGENDADA,
    sheetName: "08/2026",
    rowIndex: 2,
    colIndex: 4
  },
  // 08/2026 - Vortax Concessionária
  {
    id: "08-2026_Vortax_1",
    storeName: "Vortax Concessionária",
    name: "Elisa Ribeiro Ramos",
    eventNo: "EV-9988",
    date: "2026-08-14",
    status: VisitStatus.PENDENTE,
    sheetName: "08/2026",
    rowIndex: 2,
    colIndex: 8
  }
];

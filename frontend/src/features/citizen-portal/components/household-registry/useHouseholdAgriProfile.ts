import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  agricultureApi,
  type AgricultureProfile,
  type SubsidyRecord,
} from '../../../../api/agriculture';

export type AgriSubTab = 'land' | 'crops' | 'livestock' | 'subsidies';

const createDefaultAgriProfile = (): Partial<AgricultureProfile> => ({
  landAreaHectares: 0,
  farmerCategory: 'small',
  mainCrops: [],
  livestockDetails: {},
  additionalDetails: {
    ropani: 0,
    aana: 0,
    paisa: 0,
    daam: 0,
    landOwnership: 'आफ्नै (Own)',
    landTypes: ['बारी / पाखो'],
    irrigationType: 'मौसमी (आकासे पानी)',
    farmingPractice: 'परम्परागत',
    hasInsurance: false,
    hasLoan: false,
    marketOutlets: ['स्थानीय हाटबजार'],
    mechanization: [],
    remarks: '',
  },
});

const INITIAL_SUBSIDY: SubsidyRecord = {
  date: '',
  amount: 0,
  purpose: '',
  fiscalYear: '२०८०/८१',
};

/**
 * Shared agriculture profile state, Ropani/Hectare conversion, crop/livestock/subsidy handlers
 * for household detail and edit modals.
 */
export function useHouseholdAgriProfile(householdId: string | undefined, enabled: boolean) {
  const queryClient = useQueryClient();
  const [activeAgriSubTab, setActiveAgriSubTab] = useState<AgriSubTab>('land');
  const [customCropInput, setCustomCropInput] = useState('');
  const [agriProfileData, setAgriProfileData] = useState<Partial<AgricultureProfile>>(createDefaultAgriProfile);
  const [newSubsidy, setNewSubsidy] = useState<SubsidyRecord>(INITIAL_SUBSIDY);
  const [showSubsidyModal, setShowSubsidyModal] = useState(false);

  const { data: agriProfile, isLoading: isAgriProfileLoading } = useQuery<AgricultureProfile>({
    queryKey: ['agriculture-profile', householdId],
    queryFn: () => agricultureApi.getFarmerProfile(householdId!),
    enabled: !!householdId && enabled,
  });

  const saveAgriProfileMutation = useMutation({
    mutationFn: (data: Partial<AgricultureProfile>) => agricultureApi.saveFarmerProfile(householdId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agriculture-profile', householdId] });
      toast.success('कृषि तथा किसान प्रोफाइल विवरण सफलतापूर्वक सुरक्षित (Saved) भयो!');
    },
    onError: (err: any) => {
      toast.error('विवरण सुरक्षित हुन सकेन: ' + (err?.response?.data?.message || err.message));
    },
  });

  const addSubsidyMutation = useMutation({
    mutationFn: (data: SubsidyRecord) => agricultureApi.addSubsidy(householdId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agriculture-profile', householdId] });
      toast.success('नयाँ अनुदान विवरण सफलतापूर्वक थपियो!');
      setShowSubsidyModal(false);
      setNewSubsidy(INITIAL_SUBSIDY);
    },
    onError: (err: any) => {
      toast.error('अनुदान थप्न सकिएन: ' + (err?.response?.data?.message || err.message));
    },
  });

  useEffect(() => {
    if (!agriProfile) {
      setAgriProfileData(createDefaultAgriProfile());
      return;
    }
    const addDetails = agriProfile.additionalDetails || {};
    let rop = addDetails.ropani;
    let aan = addDetails.aana;
    const pai = addDetails.paisa;
    const daa = addDetails.daam;
    if (rop === undefined && agriProfile.landAreaHectares) {
      const totalRop = Number(agriProfile.landAreaHectares) * 19.656;
      rop = Math.floor(totalRop);
      aan = Math.round((totalRop - rop) * 16);
    }
    setAgriProfileData({
      landAreaHectares: Number(agriProfile.landAreaHectares) || 0,
      farmerCategory: agriProfile.farmerCategory || 'small',
      mainCrops: Array.isArray(agriProfile.mainCrops)
        ? agriProfile.mainCrops
        : agriProfile.mainCrops
        ? (agriProfile.mainCrops as any).split(',')
        : [],
      livestockDetails: agriProfile.livestockDetails || {},
      additionalDetails: {
        ropani: rop ?? 0,
        aana: aan ?? 0,
        paisa: pai ?? 0,
        daam: daa ?? 0,
        landOwnership: addDetails.landOwnership || 'आफ्नै (Own)',
        landTypes: addDetails.landTypes || ['बारी / पाखो'],
        irrigationType: addDetails.irrigationType || 'मौसमी (आकासे पानी)',
        farmingPractice: addDetails.farmingPractice || 'परम्परागत',
        hasInsurance: addDetails.hasInsurance || false,
        hasLoan: addDetails.hasLoan || false,
        marketOutlets: addDetails.marketOutlets || ['स्थानीय हाटबजार'],
        mechanization: addDetails.mechanization || [],
        remarks: addDetails.remarks || '',
      },
    });
  }, [agriProfile]);

  const handleLandRopaniChange = (rop: number, aan: number, pai: number, daa: number) => {
    const totalRop = (rop || 0) + (aan || 0) / 16 + (pai || 0) / 64 + (daa || 0) / 256;
    const hec = parseFloat((totalRop * 0.05087).toFixed(4));
    let cat: 'small' | 'medium' | 'commercial' = 'small';
    if (hec >= 2) cat = 'commercial';
    else if (hec >= 0.5) cat = 'medium';

    setAgriProfileData((prev) => ({
      ...prev,
      landAreaHectares: hec,
      farmerCategory: cat,
      additionalDetails: {
        ...(prev.additionalDetails || {}),
        ropani: rop,
        aana: aan,
        paisa: pai,
        daam: daa,
      },
    }));
  };

  const handleLandHectaresChange = (hec: number) => {
    const val = Number(hec) || 0;
    const totalRop = val * 19.656;
    const rop = Math.floor(totalRop);
    const rem1 = (totalRop - rop) * 16;
    const aan = Math.floor(rem1);
    const rem2 = (rem1 - aan) * 4;
    const pai = Math.floor(rem2);
    const daa = Math.round((rem2 - pai) * 4);

    let cat: 'small' | 'medium' | 'commercial' = 'small';
    if (val >= 2) cat = 'commercial';
    else if (val >= 0.5) cat = 'medium';

    setAgriProfileData((prev) => ({
      ...prev,
      landAreaHectares: val,
      farmerCategory: cat,
      additionalDetails: {
        ...(prev.additionalDetails || {}),
        ropani: rop,
        aana: aan,
        paisa: pai,
        daam: daa,
      },
    }));
  };

  const handleToggleCrop = (cropName: string) => {
    setAgriProfileData((prev) => {
      const current = prev.mainCrops || [];
      const exists = current.includes(cropName);
      return {
        ...prev,
        mainCrops: exists ? current.filter((c) => c !== cropName) : [...current, cropName],
      };
    });
  };

  const handleAddCustomCrop = () => {
    if (!customCropInput.trim()) return;
    const val = customCropInput.trim();
    setAgriProfileData((prev) => {
      const current = prev.mainCrops || [];
      if (!current.includes(val)) {
        return { ...prev, mainCrops: [...current, val] };
      }
      return prev;
    });
    setCustomCropInput('');
  };

  const handleUpdateLivestock = (key: string, delta: number) => {
    setAgriProfileData((prev) => {
      const count = Number(prev.livestockDetails?.[key] || 0);
      const nextVal = Math.max(0, count + delta);
      return {
        ...prev,
        livestockDetails: {
          ...(prev.livestockDetails || {}),
          [key]: nextVal,
        },
      };
    });
  };

  const handleSetLivestock = (key: string, val: number) => {
    setAgriProfileData((prev) => ({
      ...prev,
      livestockDetails: {
        ...(prev.livestockDetails || {}),
        [key]: Math.max(0, val || 0),
      },
    }));
  };

  const totalLivestockInAgriProfile = useMemo(() => {
    if (!agriProfileData.livestockDetails) return 0;
    return Object.values(agriProfileData.livestockDetails).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }, [agriProfileData.livestockDetails]);

  const handleToggleAgriDetailArray = (field: 'landTypes' | 'marketOutlets' | 'mechanization', item: string) => {
    setAgriProfileData((prev) => {
      const currentList: string[] = prev.additionalDetails?.[field] || [];
      const updated = currentList.includes(item)
        ? currentList.filter((x) => x !== item)
        : [...currentList, item];
      return {
        ...prev,
        additionalDetails: {
          ...(prev.additionalDetails || {}),
          [field]: updated,
        },
      };
    });
  };

  return {
    activeAgriSubTab,
    setActiveAgriSubTab,
    customCropInput,
    setCustomCropInput,
    agriProfileData,
    setAgriProfileData,
    agriProfile,
    isAgriProfileLoading,
    newSubsidy,
    setNewSubsidy,
    showSubsidyModal,
    setShowSubsidyModal,
    saveAgriProfileMutation,
    addSubsidyMutation,
    handleLandRopaniChange,
    handleLandHectaresChange,
    handleToggleCrop,
    handleAddCustomCrop,
    handleUpdateLivestock,
    handleSetLivestock,
    totalLivestockInAgriProfile,
    handleToggleAgriDetailArray,
  };
}

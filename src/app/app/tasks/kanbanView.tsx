'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, FolderPlus, Plus, Search, X } from 'lucide-react';
import TaskCard from './taskCard';
import Modal from '../../../common/components/Modal';
import { Dropdown } from '../../../common/Dropdown';
import { useQuery } from '@tanstack/react-query';
import { getCustomers } from '../../api/customers/customers';
import React from 'react';
import CreateNewTask from './createNewTask';
import { useUpdateTask } from '../../../services/mutations/tasksMutations';
import { toast } from 'react-toastify';
import { apiRequest } from '../../../common/api-request';
import { FilePlusIcon } from '../../assests/icons/icons';

interface KanBanViewProps {
  statusArr: any[];
  tasksData: any[];
  existingUsers: any[];
  userDetails?: any;
  assignedToOthers?: boolean;
  setAssignedToOthers?: any;
  assignedToMe?: boolean;
  setAssignedToMe?: any;
  checkboxItemsCustomer?: any;
  setCheckboxItemsCustomer?: any;
  checkboxItemStatus: any[];
  setCheckboxItemStatus: any;
  external?: boolean;
  setSearchText?: any;
  searchText?: string;
  isLoading?: boolean;
}
const taskSeqNumMap: Record<string, number> = {};

const KanBanView = (props: KanBanViewProps) => {
  const [show, setShow] = useState<boolean>(false);
  const [showDone, setShowDone] = useState<boolean>(false);
  const [remindType, setRemindType] = useState('Never');
  const [selectDate, setSelectedDate] = useState<Date | null>();
  const [selectAll, setSelectAll] = useState(true);
  const [draggedItem, setDraggedItem] = useState<any>();
  const [draggedOver, setDraggedOver] = useState<any>();
  const [dragOverIndex, setDragOverIndex] = useState<any>();
  const [cssFordraggedItem, setCssFordraggedItem] = useState<string>();
  const [searchTextInput, setSearchTextInput] = useState<string>('');
  const [isEditStaskMode, setIsEditStaskMode] = useState<boolean>(false);
  // const { data: allUserCustomers } = useQuery({
  //   queryKey: ['allUserCustomers'],
  //   queryFn: getCustomersByuser,
  //   refetchOnWindowFocus: false,
  // });
  const { data: allCustomers } = useQuery({
    queryKey: ['allCustomers'],
    queryFn: getCustomers,
    refetchOnWindowFocus: false,
  });

  const { data: userinfo } = useQuery({
    queryKey: ['info'],
    queryFn: () =>
      apiRequest({
        url: '/api/app-service/v1/userinfo?is_email_encrypt=true',
      }),
    refetchOnWindowFocus: false,
  });

  const [customerSearchText, setCustomerSearchText] = useState<string>();
  const updateTask = useUpdateTask();
  const statusBars = props?.statusArr
    ?.sort((a: any, b: any) => a?.seq_num - b?.seq_num)
    ?.map((item: any, i: number) => {
      let seqNum = 0;
      let tasksfilters = props?.tasksData
        ?.map((ele: any, j: number) => {
          const account = allCustomers?.data?.data?.filter(
            (data: any) => data?.customer_id == ele?.customer_id
          );
          if (item._id == ele?.task_status_id) {
            seqNum += 256;
            if (taskSeqNumMap[ele?._id] == undefined) {
              taskSeqNumMap[ele?._id] = seqNum;
            }
            return {
              ...ele,
              account: account?.length > 0 ? account[0]?.customer_name : '',
              userDetails: props?.userDetails,
            };
          }
        })
        .filter((ele: any) => ele !== undefined);
      tasksfilters?.sort(
        (a, b) => taskSeqNumMap[a?._id] - taskSeqNumMap[b?._id]
      );

      return {
        ...item,
        tasks: tasksfilters,
      };
    })
    .filter((ele: any) => ele !== undefined);

  const doneTaskId = props?.statusArr?.filter(
    (ele: any) => ele?.status_name == 'Done'
  )[0]?._id;

  const doneTasks = props?.tasksData
    ?.map((ele: any, j: number) => {
      const account = allCustomers?.data?.data?.filter(
        (data: any) => data?.customer_id == ele?.customer_id
      );
      if (doneTaskId == ele?.task_status_id)
        return {
          ...ele,
          account: account?.length > 0 ? account[0]?.customer_name : '',
          userDetails: props?.userDetails,
        };
    })
    .filter((ele: any) => ele !== undefined);

  const filterdedCustomers = useMemo(() => {
    return customerSearchText
      ? props?.checkboxItemsCustomer?.filter((ele: any) =>
        ele?.customer_name
          ?.toLowerCase()
          ?.includes(customerSearchText?.toLowerCase())
      )
      : props?.checkboxItemsCustomer;
  }, [customerSearchText, props?.checkboxItemsCustomer]);

  const toggle = useCallback(() => {
    if (show) {
      // setRemindType('Never');
      setSelectedDate(null);
      setShow(false);
    } else {
      setShow(true);
    }
  }, [show]);

  const handleCheckboxChange = (id: string) => {
    setSelectAll(false);
    props?.setCheckboxItemStatus((prevState: any) =>
      prevState.map((item: any) =>
        item._id === id ? { ...item, selected: !item.selected } : item
      )
    );
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      setCustomerSearchText('');
    };

    document.addEventListener('click', handleOutsideClick);

    return () => {
      document.removeEventListener('click', handleOutsideClick);
    };
  }, []);

  const handleCheckboxChangeCustomer = (id: string) => {
    setSelectAll(false);
    props?.setCheckboxItemsCustomer((prevState: any) =>
      prevState.map((item: any) =>
        item._id === id ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const onDragOver = (event: any, status: string) => {
    event.preventDefault();
    setDraggedOver(status);
  };

  // Function to handle the drop event
  const onDrop = async (event: any) => {
    event.preventDefault();
    const statusId = props?.statusArr?.filter(
      (ele: any) => ele?.status_name == draggedOver
    )[0]?._id;
    if (statusId === draggedItem?.task_status_id) {
      setDraggedOver(null);
      setDraggedItem(null);
    } else {
      // for (let status of statusBars)
      const droppedStatusBar = statusBars.find(
        (status) => status._id === statusId
      );
      if (droppedStatusBar) {
        for (let i = 0; i < droppedStatusBar.tasks.length; i++) {
          if (droppedStatusBar.tasks[i]._id === dragOverIndex) {
            const dropSeqNum = taskSeqNumMap[dragOverIndex];
            const dropPrevSeqNum =
              i === 0 ? 0 : taskSeqNumMap[droppedStatusBar.tasks[i - 1]._id];
            taskSeqNumMap[draggedItem._id] = (dropSeqNum + dropPrevSeqNum) / 2;
          }
        }
      }
      let data;
      if (draggedOver.toLowerCase() === 'in-progress') {
        data = {
          _id: draggedItem?._id,
          task_status_id: statusId,
          start_datetime: new Date(),
        };
      } else if (draggedOver.toLowerCase() === 'done') {
        data = {
          _id: draggedItem?._id,
          task_status_id: statusId,
          end_datetime: new Date(),
        };
      } else {
        data = {
          _id: draggedItem?._id,
          task_status_id: statusId,
        };
      }
      try {
        const res = await updateTask?.mutateAsync(data);
        if (res?.status == 200 || res?.status == 201) {
          toast?.success('Task moved to ' + draggedOver + ' successfully.');
        }
      } catch (err: any) {
        toast?.error(err?.message);
      }
      setCssFordraggedItem('');
      setDraggedOver(null);
      setDraggedItem(null);
      setDragOverIndex(null);
    }
  };

  useEffect(() => {
    if (selectAll && props?.setCheckboxItemsCustomer) {
      const customerNewArr: any[] = allCustomers?.data?.data?.map(
        (item: any) => ({
          _id: item?._id,
          customer_name: item?.customer_name,
          customer_id: item?.customer_id,
          selected: false,
        })
      );
      props?.setCheckboxItemsCustomer(customerNewArr);
    }
    if (selectAll) {
      const statusArrNew: any[] = props?.statusArr
        // ?.filter((ele: any) => ele?.status_name != 'Done')
        ?.map((item: any) => ({
          _id: item?._id,
          status_name: item?.status_name,
          selected: false,
        }));

      props?.setCheckboxItemStatus(statusArrNew);
    }
  }, [props?.statusArr, allCustomers?.data?.data, selectAll]);

  // let clickTimeout: NodeJS.Timeout | null = null;
  useEffect(() => {
    // if (clickTimeout) {
    //   clearTimeout(clickTimeout);
    //   props?.setSearchText(searchTextInput);
    // } else {
    //   clickTimeout = setTimeout(() => {
    //     props?.setSearchText(searchTextInput);
    //     clickTimeout = null;
    //   }, 0);
    // }
    props?.setSearchText && props?.setSearchText(searchTextInput);
  }, [searchTextInput]);
  const handleSearchText = (value: any) => {
    setSearchTextInput(value);
  };
  return (
    <div
      className={`${props?.external ? 'h-[100vh]' : '!h-[calc(100vh-3.375rem)]'
        } overflow-hidden`}
    >
      <div className="max-w-[1200px] my-[24px]  !shadow-none mx-auto group-data-[sidebar-size=md]:rtl:md:right-vertical-menu-md group-data-[sidebar-size=sm]:ltr:md:left-vertical-menu-sm  group-data-[sidebar-size=sm]:rtl:md:right-vertical-menu-sm group-data-[layout=horizontal]:ltr:left-0 group-data-[layout=horizontal]:rtl:right-0  print:hidden group-data-[navbar=bordered]:m-4 group-data-[navbar=bordered]:[&.is-sticky]:mt-0 transition-all ease-linear duration-300 group-data-[navbar=hidden]:hidden group-data-[navbar=scroll]:absolute group/topbar">
        <div className="layout-width">
          <div className="flex items-center  mx-auto bg-topbar border-b-2 border-topbar group-data-[topbar=dark]:bg-topbar-dark group-data-[topbar=dark]:border-topbar-dark group-data-[topbar=brand]:bg-topbar-brand group-data-[topbar=brand]:border-topbar-brand  shadow-slate-200/50 group-data-[navbar=bordered]:rounded-md group-data-[navbar=bordered]:group-[.is-sticky]/topbar:rounded-t-none group-data-[topbar=dark]:dark:bg-zink-700 group-data-[topbar=dark]:dark:border-zink-700 dark:shadow-none group-data-[topbar=dark]:group-[.is-sticky]/topbar:dark:shadow-zink-500 group-data-[topbar=dark]:group-[.is-sticky]/topbar:dark:shadow-md group-data-[navbar=bordered]:shadow-none group-data-[layout=horizontal]:group-data-[navbar=bordered]:rounded-b-none group-data-[layout=horizontal]:shadow-none group-data-[layout=horizontal]:dark:group-[.is-sticky]/topbar:shadow-none">
            <div className="flex w-full !font-[500]">
              <div className="w-3/4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectAll(true);
                    props?.setAssignedToMe && props?.setAssignedToMe(true);
                    props?.setAssignedToOthers &&
                      props?.setAssignedToOthers(true);
                  }}
                  className={`mr-[10px] ${!selectAll ? 'bg-white text-[#202B37]' : 'border-gray-500'
                    }    text-[#637083] btn border-[1px] border-[#CED2DA]`}
                >
                  All
                </button>

                {/* <button
                  type="button"
                  onClick={() => setShowDone(!showDone)}
                  className={`mx-2 mb-2 ${
                    !showDone ? 'bg-white text-[#202B37]' : 'border-gray-500'
                  }    text-[#637083] btn border-[1px] border-[#CED2DA]`}
                >
                  Completed task
                </button> */}
                {props?.external ? (
                  ''
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        props?.setAssignedToMe(!props?.assignedToMe);
                        setSelectAll(false);
                      }}
                      className={`mr-[10px] ${!props?.assignedToMe
                        ? 'bg-white text-[#202B37]'
                        : 'border-gray-500'
                        }    text-[#637083] btn border-[1px] border-[#CED2DA]`}
                    >
                      Assigned to me
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        props?.setAssignedToOthers(!props?.assignedToOthers);
                        setSelectAll(false);
                      }}
                      className={`mr-[10px] ${!props?.assignedToOthers
                        ? 'bg-white text-[#202B37]'
                        : 'border-gray-500'
                        }    text-[#637083] btn border-[1px] border-[#CED2DA]`}
                    >
                      Assigned to others
                    </button>
                  </>
                )}
                {props?.external ? (
                  ''
                ) : (
                  <Dropdown className="inline-flex">
                    <Dropdown.Trigger
                      type="button"
                      className="mr-[10px]  bg-white  w-[200px] text-[#637083] btn  border-[1px] border-[#CED2DA] "
                      id="dropdownMenuButton"
                      data-bs-toggle="dropdown"
                    >
                      <div className="flex items-center justify-between w-full">
                        <div>
                          <p>
                            {props?.checkboxItemsCustomer?.some(
                              (customer: any) => customer.selected
                            ) && props?.checkboxItemsCustomer?.length > 0 ? (
                              <span className="flex">
                                <p
                                  className={`${props?.checkboxItemsCustomer.filter(
                                    (customer: any) => customer.selected
                                  )[0]?.customer_name?.length <= 20
                                    ? ''
                                    : 'w-[140px] text-left overflow-hidden text-ellipsis whitespace-nowrap'
                                    } `}
                                >
                                  {
                                    props?.checkboxItemsCustomer.filter(
                                      (customer: any) => customer.selected
                                    )[0]?.customer_name
                                  }
                                </p>
                                <span>*</span>
                              </span>
                            ) : (
                              'All customers'
                            )}
                          </p>
                        </div>
                        <div>
                          <ChevronDown className="relative left-[6px] text-[#637083] w-[20px] h-[20px]" />
                        </div>
                      </div>
                    </Dropdown.Trigger>
                    <Dropdown.Content
                      placement="bottom-start"
                      className="absolute z-50 p-[6px] ltr:text-left rtl:text-right w-[296px] bg-white border-[1px] border-[#CED2DA] rounded-lg shadow-md !left-[calc((100wh-1200px)/2)] dropdown-menu  dark:bg-zink-600"
                      aria-labelledby="dropdownMenuButton"
                    >
                      <ul
                        className="text-sm text-gray-700 dark:text-gray-200 dropdownClick max-h-[360px] overflow-y-auto scroll overflow-x-hidden"
                        aria-labelledby="dropdownMenuIconButton"
                      >
                        <li className="pl-[12px] bg-[#F9FAFB] rounded-[6px] py-[6px]">
                          <div className="flex items-center gap-2 w-full">
                            <span>
                              {' '}
                              <Search className="  w-4 text-gray-400 h-4 " />
                            </span>{' '}
                            <input
                              type="text"
                              placeholder="Search customer"
                              className="outline-none bg-transparent !text-[#202B37] placeholder-gray-400 text-[16px] placeholder:font-normal"
                              value={customerSearchText}
                              onChange={(e: any) =>
                                setCustomerSearchText(e?.target?.value)
                              }
                            />
                          </div>
                        </li>
                        <li>
                          <div
                            className="flex items-center rounded dark:hover:bg-gray-600  cursor-pointer"
                            onClick={() => {
                              props?.setCheckboxItemsCustomer((prev: any) => {
                                const history = [...prev];
                                return history?.map((ele: any) => {
                                  return {
                                    ...ele,
                                    selected: false,
                                  };
                                });
                              });
                            }}
                          >
                            <label
                              className={
                                props?.checkboxItemsCustomer?.some(
                                  (customer: any) => customer.selected
                                )
                                  ? 'w-full p-[8px] font-normal text-[16px] text-[#202B37] dark:text-gray-300 cursor-pointer'
                                  : 'w-full p-[8px] font-normal text-[16px] text-[#3B82F6] dark:text-gray-300 cursor-pointer'
                              }
                            >
                              All customers
                            </label>
                          </div>
                        </li>
                        {filterdedCustomers?.map((item: any, i: number) => (
                          <li key={i}>
                            <div
                              className="flex items-center rounded dark:hover:bg-gray-600 cursor-pointer"
                              onClick={() =>
                                handleCheckboxChangeCustomer(item?._id)
                              }
                            >
                              <label
                                htmlFor={`checkbox-item-${i}`}
                                className={
                                  !item?.selected
                                    ? 'w-full p-[8px] font-normal text-[16px] text-[#202B37] dark:text-gray-300 hover:text-[#3B82F6] cursor-pointer'
                                    : 'w-full p-[8px] font-normal text-[16px] text-[#3B82F6] dark:text-gray-300 cursor-pointer'
                                }
                              >
                                {item?.customer_name}
                              </label>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </Dropdown.Content>
                  </Dropdown>
                )}

                <Dropdown className="inline-flex z-[50]">
                  <Dropdown.Trigger
                    type="button"
                    className="mr-[10px]   bg-white text-[#637083] btn w-[150px]  border-[1px] border-[#CED2DA] "
                    id="dropdownMenuButton"
                    data-bs-toggle="dropdown"
                  >
                    <div className="flex items-center justify-between w-full">
                      <p>
                        {' '}
                        Status
                        {props?.checkboxItemStatus?.some((ele) => ele?.selected)
                          ? '*'
                          : ''}
                      </p>
                      <ChevronDown className="relative left-[6px] text-[#637083] w-[20px] h-[20px] " />
                    </div>
                  </Dropdown.Trigger>
                  <Dropdown.Content
                    placement="bottom-start"
                    className="absolute z-50 p-2 ltr:text-left rtl:text-right !w-[150px] bg-white border-[1px] border-[#CED2DA] rounded-lg shadow-md !left-[calc((100wh-1360px)/2)] dropdown-menu  dark:bg-zink-600"
                    aria-labelledby="dropdownMenuButton"
                  >
                    <ul
                      className="text-sm text-gray-700 dark:text-gray-200 dropdownClick"
                      aria-labelledby="dropdownMenuIconButton"
                    >
                      {props?.checkboxItemStatus?.map(
                        (item: any, i: number) => (
                          <li key={i}>
                            <div className="flex items-center ps-2 rounded dark:hover:bg-gray-600">
                              <input
                                type="checkbox"
                                id={`checkbox-item-${i}`}
                                checked={item?.selected}
                                onChange={() => handleCheckboxChange(item?._id)}
                                className="w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 rounded dark:focus:ring-blue-600 dark:ring-offset-gray-700 dark:focus:ring-offset-gray-700 dark:bg-gray-600 dark:border-gray-500"
                              />
                              <label
                                htmlFor={`checkbox-item-${i}`}
                                className="w-full py-2 ms-2 text-[16px] font-medium text-gray-900 rounded dark:text-gray-300"
                              >
                                {item?.status_name}
                              </label>
                            </div>
                          </li>
                        )
                      )}
                    </ul>
                  </Dropdown.Content>
                </Dropdown>
              </div>

              <div className="flex w-1/4 mr-[10px]  items-center border-[#CED2DA] rounded-md px-[8px] py-[6px] bg-[#F9FAFB]">
                <span>
                  <Search className="h-[20px] w-[20px] text-[#97A1AF]" />
                </span>
                <input
                  type="text"
                  name="firstName"
                  id="firstName"
                  value={searchTextInput}
                  autoComplete="off"
                  onChange={(e) => handleSearchText(e.target.value)}
                  className="form-input border-none placeholder:font-normal placeholder:text-[#97A1AF] text-[#414E62] !bg-[#F9FAFB] !text-[14px] !pl-2 !pt-0 !pb-0 float-end  dark:border-zink-500 focus:outline-none focus:border-[#202B37] disabled:bg-slate-100 dark:disabled:bg-zink-600 disabled:border-slate-300 dark:disabled:border-zink-500 dark:disabled:text-zink-200 disabled:text-slate-500 dark:text-zink-100 dark:bg-zink-700 dark:focus:border-custom-800  dark:placeholder:text-zink-200"
                  placeholder="Search tasks"
                />
                <span>
                  <X
                    className={`h-[20px] w-[20px] text-black cursor-pointer ${searchTextInput != '' ? 'visible' : 'invisible'
                      }`}
                    onClick={() => setSearchTextInput('')}
                  />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="">
        {props?.isLoading ? (
          <div className="h-screen flex flex-col items-center justify-center space-y-2 ">
            <div
              className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-solid border-white border-r-[#80c2fe] align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"
              role="status"
            >
              <span className="!absolute !-m-px !h-px !w-px !overflow-hidden !whitespace-nowrap !border-0 !p-0 ![clip:rect(0,0,0,0)]">
                Loading...
              </span>
            </div>
            {/* <span className="text-white mx-10">Loading...</span> */}
          </div>
        ) : (
          <div className="flex border-t-[1px] border-gray-200  bg-[#F9FAFB] overflow-x-auto pl-[calc((100vw-1232px)/2)] overflow-y-hidden scroll h-[calc(100vh-8.875rem)]">
            {(props?.tasksData && props?.tasksData?.length > 0) ||
              props?.checkboxItemStatus?.some((ele) => ele?.selected) ? (
              <div className="flex ">
                {statusBars?.map((item: any, i: number) => (
                  <div
                    key={i}
                    className={`column-container !scroll !w-[470px]  h-[calc(100vh-8.5rem)] first:!pl-[16px] !px-[30px] overflow-y-auto   ${'border-r-[1px] last:border-none border-[#E4E7EC]'}`}
                    onDragOver={(e) => onDragOver(e, item?.status_name)}
                    onDrop={onDrop}
                  >
                    <div className="mt-[24px] relative">
                      <h6 className="text-[#637083] font-normal text-[14px] mb-4">
                        {item?.status_name}
                      </h6>
                      {item?.status_name === 'New' && !props?.external && (
                        <div className="my-4 ">
                          <button
                            type="button"
                            onClick={() => {
                              toggle(), setIsEditStaskMode(false);
                            }}
                            className="text-[#414E62] text-base   btn text-left w-full rounded-md px-3 border-[#E4E7EC]"
                          >
                            <Plus className="inline-block size-4 mr-2" />
                            <span className="align-middle  relative top-[-1px]">
                              Create task
                            </span>
                          </button>
                        </div>
                      )}
                      {item?.tasks?.length == 0 ? (
                        <div className="flex justify-center mt-20 text-center">
                          <span className="text-[24px] text-center"></span>
                        </div>
                      ) : (
                        item?.tasks?.map((ele: any, j: number) => (
                          <React.Fragment key={j}>
                            <TaskCard
                              j={j}
                              ele={ele}
                              // existingUsers={props?.existingUsers}
                              // taskStatus={props?.statusArr}
                              isDraggable={true}
                              setDraggedItem={setDraggedItem}
                              userDetails={props?.userDetails}
                              draggedItem={draggedItem}
                              draggedOver={draggedOver}
                              setDragOverIndex={setDragOverIndex}
                              setCssFordraggedItem={setCssFordraggedItem}
                              cssFordraggedItem={cssFordraggedItem}
                            />
                          </React.Fragment>
                        ))
                      )}
                    </div>
                  </div>
                ))}
                {showDone ? (
                  <div
                    className={`column-container w-[470px] !flex-1  h-[calc(100vh-8.275rem)] px-4 overflow-auto hover:overflow-y-auto border-none`}
                    onDragOver={(e) => onDragOver(e, 'Done')}
                    onDrop={onDrop}
                  >
                    <div className="">
                      <h6 className="text-[#141C24] text-[16px] mb-4">Done</h6>

                      {doneTasks?.length == 0 ? (
                        <div className="flex justify-center mt-20 text-center">
                          <span className="text-[24px] text-center">
                            No tasks to display
                          </span>
                        </div>
                      ) : (
                        doneTasks?.map((ele: any, j: number) => (
                          <React.Fragment key={j}>
                            <TaskCard
                              j={j}
                              ele={ele}
                              // existingUsers={props?.existingUsers}
                              // taskStatus={props?.statusArr}
                              done={true}
                              isDraggable={true}
                              setDraggedItem={setDraggedItem}
                              draggedItem={draggedItem}
                              draggedOver={draggedOver}
                              setDragOverIndex={setDragOverIndex}
                              setCssFordraggedItem={setCssFordraggedItem}
                              cssFordraggedItem={cssFordraggedItem}
                            />
                          </React.Fragment>
                        ))
                      )}
                    </div>
                  </div>
                ) : (
                  ''
                )}
              </div>
            ) : (
              !props?.isLoading && (
                <div className="flex flex-col gap-5 items-center w-[1200px] h-screen">
                  <div className="flex flex-col items-center justify-center pt-[150px] gap-6">
                    <span>
                      <FilePlusIcon className="text-[#141C24]" />
                    </span>
                    <div className="flex text-center !text-[#141C24] !font-normal">
                      {' '}
                      {userinfo?.data?.first_name}, you don’t have any task{' '}
                      <br /> Let’s create a new task to plan your day
                    </div>
                    <button
                      type="button"
                      onClick={toggle}
                      className={`bg-[#F9FAFB] px-[14px] font-medium rounded-md pb-[8px] text-[#141C24] btn border-[#637083]  dark:ring-custom-400/20`}
                    // onClick={handleSubmit(updateTaskDetails)}
                    >
                      Create new
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>

      {show && (
        <Modal
          show={show}
          onHide={() => setShow(false)}
          id="defaultModal"
          modal-center="true"
          className="fixed flex flex-col transition-all duration-300 ease-in-out left-2/4 z-drawer -translate-x-2/4 -translate-y-2/4"
          dialogClassName="w-screen md:w-[750px] bg-white shadow rounded-md dark:bg-zink-600"
        >
          <Modal.Body className="max-h-[calc(theme('height.screen')_-_61px)] p-4 overflow-y-auto barScroll">
            <CreateNewTask
              onHide={toggle}
              allCustomers={allCustomers}
              existingUsers={props?.existingUsers}
              remindType={remindType}
              setRemindType={setRemindType}
              statusArr={props?.statusArr}
              userDetails={props?.userDetails}
              isEditMode={isEditStaskMode}
            />
          </Modal.Body>
        </Modal>
      )}
    </div>
  );
};

export default KanBanView;
